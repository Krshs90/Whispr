import test from 'node:test';
import assert from 'node:assert/strict';
import { detectFastToolCall } from '../electron/ai/llm.js';

const cases = {
  "what's the weather in Chicago": 'get_weather',
  'what is the weather in Tokyo?': 'get_weather',
  "what's the weather today": 'get_weather',
  "what's the latest tech news": 'get_news',
  'what is NVDA stock': 'get_stocks',
  "what's playing": 'play_music',
  "what's playing on spotify": 'play_music',
  'what is playing right now': 'play_music',
  'what song is playing': 'play_music',
  'now playing': 'play_music',
  'set volume to 40': 'whispr_control',
  "what's on my screen": undefined,
  "what's the capital of France": undefined,
  'what is the derivative of x^2?': undefined,
};

for (const [question, tool] of Object.entries(cases)) {
  test(`"${question}" goes to ${tool ?? 'the model'}`, () => {
    assert.equal(detectFastToolCall(question)?.tool, tool);
  });
}
