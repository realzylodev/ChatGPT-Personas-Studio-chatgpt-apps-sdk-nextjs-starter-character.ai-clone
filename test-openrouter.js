// Simple test script to verify OpenRouter API integration
// Run with: node test-openrouter.js

const OpenAI = require('openai');

const openai = new OpenAI({
  baseURL: "https://openrouter.ai/api/v1",
  apiKey: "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",
  defaultHeaders: {
    "HTTP-Referer": "https://chatgpt-personas-studio.vercel.app",
    "X-Title": "ChatGPT Personas Studio",
  },
});

async function testOpenRouter() {
  try {
    console.log('Testing OpenRouter API connection...');
    
    const completion = await openai.chat.completions.create({
      model: "qwen/qwen3-235b-a22b:free",
      messages: [
        {
          role: "user",
          content: "Hello! Please respond with 'OpenRouter integration successful' if you can see this message."
        }
      ],
      max_tokens: 50,
      temperature: 0.7,
    });

    const response = completion.choices[0]?.message?.content || 'No response';
    console.log('✅ OpenRouter API Response:', response);
    console.log('✅ Integration successful!');
    
  } catch (error) {
    console.error('❌ OpenRouter API Error:', error.message);
    console.error('❌ Integration failed!');
  }
}

testOpenRouter();