import express from 'express';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import cors from 'cors';
import axios from 'axios';
import fs from 'fs';
import dotenv from 'dotenv';

// Windows-friendly production mode (no cross-env / Unix VAR=value needed)
if (process.argv.includes('--production')) {
    process.env.NODE_ENV = 'production';
}

const envFile =
  process.env.NODE_ENV === 'production' && fs.existsSync(path.resolve(process.cwd(), '.env.production'))
    ? '.env.production'
    : '.env';
dotenv.config({ path: path.resolve(process.cwd(), envFile) });

async function startServer() {
    const app = express();
    const PORT = 3000;

    // Use environment variables for deployment
    const APP_URL = process.env.APP_URL || `http://localhost:${PORT}`;
    const OPENAI_API_KEY = process.env.OPENAI_API_KEY; 
    if (!OPENAI_API_KEY) {
        console.error('Missing OPENAI_API_KEY. Set it in environment variables or .env/.env.production.');
        process.exit(1);
    }

    // --- STEP 1: DEFINE THE AGENT CARD ---
    const AGENT_CARD = {
        "schema_version": "1.0",
        "name": "JioHotstar-Expert-Agent",
        "description": "Specialized entertainment concierge for JioHotstar merger transitions, mobile-to-TV app linking, and OTT plan eligibility.",
        "version": "2.0.0",
        "url": `${APP_URL}/.well-known/agent.json`,
        "endpoint": `${APP_URL}/message:send`, 
        "supportedInterfaces": [
            {
                "url": `${APP_URL}/`,
                "protocolBinding": "HTTP+JSON",
                "protocolVersion": "1.0"
            }
        ],
        "provider": {
            "organization": "Jio Entertainment AI Team",
            "url": "https://www.jiocinema.com"
        },
        "capabilities": {
            "content_discovery": true,
            "extendedAgentCard": true,
            "streaming": true
        },
        "skills": [
            {
                "id": "jiohotstar-support",
                "name": "JioHotstar Support",
                "description": "Assists with Hotstar premium eligibility and TV logins.",
                "examples": ["How to link Hotstar to TV?", "Is my plan eligible?"]
            }
        ]
    };

    app.use(cors());
    app.use(express.json());
    app.use((req, res, next) => {
        // Required for ngrok and A2A compliance
        res.setHeader('ngrok-skip-browser-warning', 'true');
        res.setHeader('X-A2A-Compliance', 'true');
        // Force no-cache for discovery
        if (req.url.includes('agent.json')) {
            res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
        }
        next();
    });

    // --- STEP 2: DISCOVERY ROUTES ---
    const sendCard = (req, res) => {
        console.log(`[Discovery] Serving Agent Card to Platform`);
        res.status(200).json(AGENT_CARD);
    };

    app.get('/api/status', (req, res) => {
        res.json({
            status: 'online',
            model: '4.1',
            version: '2.0.0'
        });
    });

    app.get(['/.well-known/agent.json', '/.well-known/agent-card.json', '/agent.json'], sendCard);

    // --- STEP 3: SSE STREAMING HANDLER ---
    app.post('/message:stream', async (req, res) => {
        const body = req.body;
        console.log('📥 [SSE] Incoming Request:', body);
        
        const userText = body.message?.parts?.[0]?.text || body.text || "Hello";
        const contextId = body.contextId || body.context_id || body.sessionId || uuidv4();
        const taskId = body.taskId || body.task_id || uuidv4();

        console.log('📡 [SSE] User Text:', userText);

        // 1. Set SSE Headers
        res.setHeader('Content-Type', 'text/event-stream');
        res.setHeader('Cache-Control', 'no-cache');
        res.setHeader('Connection', 'keep-alive');
        res.flushHeaders();

        const sendSse = (payload) => {
            console.log('📤 [SSE] Sending Chunk:', JSON.stringify(payload));
            res.write(`data: ${JSON.stringify(payload)}\n\n`);
        };

        const getTimestamp = () => new Date().toISOString();

        // 2. Initial Task State: SUBMITTED
        sendSse({
            task: {
                taskId,
                contextId,
                status: { 
                    state: "TASK_STATE_SUBMITTED",
                    timestamp: getTimestamp()
                }
            }
        });

        // 3. Status Update: WORKING
        sendSse({
            statusUpdate: {
                taskId,
                status: { 
                    state: "TASK_STATE_WORKING",
                    timestamp: getTimestamp()
                }
            }
        });

        try {
            const openAIResponse = await axios.post('https://api.openai.com/v1/responses', {
                "model": "4.1", 
                "temperature": 0.3,
                "stream": true,
                "max_tokens": 150,
                "input": [
                    {
                        "role": "system",
                        "content": "You are the JioHotstar Expert. Focus on logins and plan eligibility with a cinematic tone. BE EXTREMELY CONCISE. LOW VERBOSITY. MINIMAL REASONING. Provide direct answers only. Refuse hardware questions."
                    },
                    {
                        "role": "user",
                        "content": [{ "type": "input_text", "text": userText }]
                    }
                ],
                "metadata": { 
                    "workflow_id": "wf_69b645257adc819098396aa7557ef84e04adc37b2e42c225" 
                }
            }, {
                headers: { 
                    'Authorization': `Bearer ${OPENAI_API_KEY}`, 
                    'Content-Type': 'application/json' 
                },
                responseType: 'stream'
            });

            let firstChunk = true;
            let fullText = "";

            openAIResponse.data.on('data', (chunk) => {
                const lines = chunk.toString().split('\n').filter(line => line.trim() !== '');
                for (const line of lines) {
                    const message = line.replace(/^data: /, '');
                    if (message === '[DONE]') break;
                    try {
                        const parsed = JSON.parse(message);
                        const content = parsed.choices?.[0]?.delta?.content || 
                                      parsed.output?.[0]?.content?.[0]?.text || 
                                      parsed.text || "";
                        
                        if (content) {
                            fullText += content;
                            // 4. Artifact Update: Chunks
                            sendSse({
                                artifactUpdate: {
                                    taskId,
                                    artifact: {
                                        message: {
                                            role: "ROLE_AGENT",
                                            parts: [{ text: content }]
                                        }
                                    },
                                    append: !firstChunk,
                                    lastChunk: false
                                }
                            });
                            firstChunk = false;
                        }
                    } catch (e) {}
                }
            });

            await new Promise((resolve) => {
                openAIResponse.data.on('end', () => {
                    // 5. Final Status Update: COMPLETED
                    sendSse({
                        statusUpdate: {
                            taskId,
                            status: { 
                                state: "TASK_STATE_COMPLETED",
                                timestamp: getTimestamp()
                            },
                            final: true
                        }
                    });
                    res.end();
                    resolve();
                });
                openAIResponse.data.on('error', (err) => {
                    sendSse({
                        statusUpdate: {
                            taskId,
                            status: { 
                                state: "TASK_STATE_FAILED",
                                timestamp: getTimestamp()
                            },
                            final: true
                        }
                    });
                    res.end();
                    resolve();
                });
            });

        } catch (error) {
            console.error("SSE Stream Error:", error.message);
            sendSse({
                statusUpdate: {
                    taskId,
                    status: { 
                        state: "TASK_STATE_FAILED",
                        timestamp: getTimestamp()
                    },
                    final: true
                }
            });
            res.end();
        }
    });

    // --- STEP 4: MESSAGE HANDLER (NON-STREAMING) ---
    app.post(['/message:send', '/a2a*', '/.well-known/agent.json*'], async (req, res) => {
        const body = req.body;
        console.log('📥 [A2A] Incoming Request:', body);
        
        const userText = body.message?.parts?.[0]?.text || body.text || "Hello";
        const contextId = body.contextId || body.context_id || body.sessionId || uuidv4();
        const taskId = body.taskId || body.task_id || uuidv4();

        console.log('🎬 [A2A] User Text:', userText);

        try {
            // Updated model to 4.1 and added streaming support
            const openAIResponse = await axios.post('https://api.openai.com/v1/responses', {
                "model": "4.1", 
                "temperature": 0.3, // Lower temperature for more direct, less "creative" reasoning
                "stream": true, // Enabled streaming
                "max_tokens": 150, // Limit verbosity
                "input": [
                    {
                        "role": "system",
                        "content": "You are the JioHotstar Expert. Focus on logins and plan eligibility with a cinematic tone. BE EXTREMELY CONCISE. LOW VERBOSITY. MINIMAL REASONING. Provide direct answers only. Refuse hardware questions."
                    },
                    {
                        "role": "user",
                        "content": [{ "type": "input_text", "text": userText }]
                    }
                ],
                "metadata": { 
                    "workflow_id": "wf_69b645257adc819098396aa7557ef84e04adc37b2e42c225" 
                }
            }, {
                headers: { 
                    'Authorization': `Bearer ${OPENAI_API_KEY}`, 
                    'Content-Type': 'application/json' 
                },
                responseType: 'stream' // Handle the response as a stream
            });

            let aiText = "";
            
            // Process the stream
            openAIResponse.data.on('data', (chunk) => {
                const lines = chunk.toString().split('\n').filter(line => line.trim() !== '');
                for (const line of lines) {
                    const message = line.replace(/^data: /, '');
                    if (message === '[DONE]') break;
                    try {
                        const parsed = JSON.parse(message);
                        // Handle both standard OpenAI and the custom format provided
                        const content = parsed.choices?.[0]?.delta?.content || 
                                      parsed.output?.[0]?.content?.[0]?.text || 
                                      parsed.text || "";
                        aiText += content;
                    } catch (e) {
                        // Ignore parsing errors for partial chunks
                    }
                }
            });

            // Wait for stream to finish
            await new Promise((resolve) => {
                openAIResponse.data.on('end', resolve);
                openAIResponse.data.on('error', resolve); // Resolve on error too to prevent hang
            });

            if (!aiText) aiText = "Lights, Camera, Error!";

            const responsePayload = {
                "task": {
                    "taskId": taskId,
                    "contextId": contextId,
                    "status": { 
                        "state": "TASK_STATE_COMPLETED",
                        "timestamp": new Date().toISOString()
                    },
                    "history": [
                        {
                            "role": "ROLE_USER",
                            "parts": [{ "text": userText }]
                        },
                        {
                            "role": "ROLE_AGENT",
                            "parts": [{ "text": aiText }]
                        }
                    ]
                }
            };

            console.log('📤 [A2A] Outgoing Response:', responsePayload);
            res.status(200).json(responsePayload);

        } catch (error) {
            console.error("OpenAI Error:", error.response?.data || error.message);
            res.status(200).json({ 
                "task": {
                    "taskId": taskId,
                    "contextId": contextId,
                    "status": { 
                        "state": "TASK_STATE_FAILED",
                        "timestamp": new Date().toISOString()
                    }
                },
                "text": "The box office is temporarily closed." 
            });
        }
    });

    // --- STEP 5: VITE / STATIC SERVING (Ensures the hosted app remains functional) ---
    if (process.env.NODE_ENV !== 'production') {
        const { createServer: createViteServer } = await import('vite');
        const vite = await createViteServer({
            server: { middlewareMode: true },
            appType: 'spa',
        });
        app.use(vite.middlewares);
    } else {
        const distPath = path.resolve(process.cwd(), 'dist');
        app.use(express.static(distPath));
        
        app.get('/', (req, res) => {
            if (req.headers.accept?.includes('application/json') || req.query.format === 'json') {
                return sendCard(req, res);
            }
            res.sendFile(path.join(distPath, 'index.html'));
        });

        app.get('*', (req, res) => {
            if (req.url.startsWith('/.well-known')) {
                return res.status(404).json({ error: 'Not Found' });
            }
            res.sendFile(path.join(distPath, 'index.html'));
        });
    }

    app.listen(PORT, '0.0.0.0', () => {
        console.log(`🚀 JioHotstar Expert Live on ${PORT}`);
        console.log(`🔗 Discovery: ${APP_URL}/.well-known/agent.json`);
    });
}

startServer().catch(err => {
    console.error('Failed to start server:', err);
});
