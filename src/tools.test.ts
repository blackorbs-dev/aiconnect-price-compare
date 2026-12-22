// The tool source as the SDK's tool loop calls it: the definitions it lists, JSON results, and failures in the
// `Tool error: ` form the model reads.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isToolError } from '@tensorpass/aiconnect';
import { catalogTools, COMPARE_PRODUCTS, GET_PRICES, SEARCH_PRODUCTS } from './tools.ts';

test('the source lists three read only tools with object schemas', async () => {
  const tools = await catalogTools.listTools();
  assert.deepEqual(tools.map((tool) => tool.name), [SEARCH_PRODUCTS, GET_PRICES, COMPARE_PRODUCTS]);
  for (const tool of tools) {
    assert.equal(tool.annotations?.readOnlyHint, true);
    assert.equal(tool.inputSchema.type, 'object');
  }
});

test('a call returns JSON text', async () => {
  const result = await catalogTools.callTool(GET_PRICES, { productId: 'pixel-9' });
  assert.equal(typeof result, 'string');
  assert.equal(JSON.parse(result as string).product.id, 'pixel-9');
});

test('a bad argument comes back as a tool error, not as data', async () => {
  const result = await catalogTools.callTool(GET_PRICES, { productId: 'pixel-99' });
  assert.equal(typeof result, 'string');
  assert.ok(isToolError(result as string));
});

test('an unknown tool throws, which the loop gives the model as a tool error', async () => {
  await assert.rejects(catalogTools.callTool('delete_store', {}), /Unknown tool/);
});
