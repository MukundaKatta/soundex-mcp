# soundex-mcp

[![npm](https://img.shields.io/npm/v/@mukundakatta/soundex-mcp.svg)](https://www.npmjs.com/package/@mukundakatta/soundex-mcp)
[![mcp](https://img.shields.io/badge/protocol-MCP-blue.svg)](https://modelcontextprotocol.io)

MCP server: phonetic encoding for "sounds like" matching of English names.
No deps.

## Tools

- `soundex` — Russell Soundex (1918). 4-char code, padded with `0`. `Robert` and `Rupert` → `R163`.
- `metaphone` — Lawrence Philips Metaphone (1990). Variable-length code. `Smith` and `Smyth` share the same prefix.

## Configure

```json
{ "mcpServers": { "soundex": { "command": "npx", "args": ["-y", "@mukundakatta/soundex-mcp"] } } }
```

## License

MIT.
