// The assistant's three tools, served from the page with no MCP server: a `ToolSource` is any object with
// `listTools` and `callTool` (README, "Web Components quickstart"; `ToolSource` in @tensorpass/aiconnect). Each result
// is JSON text the model reads. A failure goes back through `toolError`, so the model reads it as a failed call and
// corrects its arguments instead of taking the message for data. All three only read the catalog, so they carry
// `readOnlyHint: true`: a chat that turns tool approval on later runs them with no card.

import { toolError } from '@tensorpass/aiconnect';
import type { ToolDefinition, ToolSource } from '@tensorpass/aiconnect';
import { CATEGORIES, compareProducts, getPrices, MAX_RESULTS, PRODUCTS, searchProducts } from './catalog.ts';
import type { Comparison, Prices, Search } from './catalog.ts';

export const SEARCH_PRODUCTS = 'search_products';
export const GET_PRICES = 'get_prices';
export const COMPARE_PRODUCTS = 'compare_products';

const READ_ONLY = { readOnlyHint: true, openWorldHint: false };

export const TOOL_DEFINITIONS: ToolDefinition[] = [
  {
    name: SEARCH_PRODUCTS,
    title: 'Search products',
    description: 'Find products in this site\'s catalog. Each filter narrows the results: send only the filters the '
      + 'visitor named. With no arguments it lists every product. Each result gives the product id that get_prices '
      + 'and compare_products take, its cheapest total (price plus shipping) among the stores that have it in stock, '
      + 'with that offer\'s stock (low_stock gives the units left), '
      + `and the stores that ship it free. Results are sorted cheapest first, at most ${MAX_RESULTS}. If nothing matches, `
      + 'the hint says which filter to drop.',
    annotations: READ_ONLY,
    inputSchema: {
      type: 'object',
      properties: {
        query: {
          type: 'string',
          maxLength: 100,
          description: 'Words of a product name or brand, such as "pixel 9" or "sony". Leave it out to list every '
            + 'product or to filter by category alone.',
        },
        category: {
          type: 'string',
          enum: [...CATEGORIES],
          description: 'The kind of product. Leave it out for every kind.',
        },
        maxPrice: {
          type: 'number',
          minimum: 0,
          description: 'The most the visitor will pay in US dollars, shipping included. Leave it out, or send 0, for '
            + 'any price.',
        },
      },
      additionalProperties: false,
    },
  },
  {
    name: GET_PRICES,
    title: 'Get prices',
    description: 'Every store\'s offer for one product: price, shipping (0 means free shipping), total, stock '
      + '(in_stock, low_stock with the units left, or out_of_stock) and delivery days, sorted by total. '
      + 'Call it before stating any price.',
    annotations: READ_ONLY,
    inputSchema: {
      type: 'object',
      properties: {
        productId: {
          type: 'string',
          enum: PRODUCTS.map((product) => product.id),
          description: 'The product id, as search_products returns it.',
        },
      },
      required: ['productId'],
      additionalProperties: false,
    },
  },
  {
    name: COMPARE_PRODUCTS,
    title: 'Compare products',
    description: 'Compare 2 to 4 products side by side: each one\'s cheapest available total and store, its range of '
      + 'totals, how many stores have it in stock and which stores ship it free, and which product is cheapest '
      + 'and by how much.',
    annotations: READ_ONLY,
    inputSchema: {
      type: 'object',
      properties: {
        productIds: {
          type: 'array',
          items: { type: 'string', enum: PRODUCTS.map((product) => product.id) },
          minItems: 2,
          maxItems: 4,
          description: 'The ids of the products to compare, as search_products returns them.',
        },
      },
      required: ['productIds'],
      additionalProperties: false,
    },
  },
];

type Answer = Search | Prices | Comparison;

const ANSWERS: Record<string, (args: Record<string, unknown>) => Answer> = {
  [SEARCH_PRODUCTS]: searchProducts,
  [GET_PRICES]: getPrices,
  [COMPARE_PRODUCTS]: compareProducts,
};

export const catalogTools: ToolSource = {
  listTools: async () => TOOL_DEFINITIONS,
  async callTool(name, args) {
    const answer = ANSWERS[name];
    if (!answer) {
      throw new Error(`Unknown tool ${name}`);
    }
    const result = answer(args);
    return 'error' in result ? toolError(result.error) : JSON.stringify(result);
  },
};
