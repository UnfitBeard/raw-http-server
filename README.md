# Raw HTTP Server

A small HTTP server built from scratch with Node.js, TypeScript, TCP sockets, and raw HTTP parsing. This is primarily a learning project for understanding what happens below frameworks such as Express: reading bytes, parsing request headers, tracking request bodies, handling multiple connections, and writing HTTP responses.

> **Project status:** This repository is experimental and is not ready to replace a production HTTP server. Some HTTP features are intentionally unfinished or have known implementation issues. The code is best used as a study project and a starting point for further experiments.

## What it can do

The main server, [`src/my_own_http_server.ts`](src/my_own_http_server.ts), currently:

- Opens a TCP listener on port `1234`
- Accepts incoming connections
- Reads and buffers incoming request data
- Recognizes the end of an HTTP header section
- Parses a basic request line and header fields
- Tracks a `Content-Length` request body
- Returns `Server: my_first_http_server` in response headers
- Returns `hello world\n` for ordinary requests
- Attempts to echo request bodies for `/echo`
- Sends a small error response for recognized `HTTPError` cases
- Closes HTTP/1.0 connections after one response

The repository also includes a tiny buffered TCP server and client under [`learning_modules`](learning_modules). These demonstrate basic Node.js socket writing and the difference between scheduling data and waiting for the socket to drain.

## Requirements

- [Node.js](https://nodejs.org/) with ES module support
- npm
- A terminal and a tool such as `curl`

## Installation

Clone the repository and install the development dependencies:

```bash
git clone https://github.com/GeoNjunge/raw-http-server.git
cd raw-http-server
npm install
```

## Run the HTTP server

Start the main server:

```bash
npm run dev
```

When it starts, you should see:

```text
Server listening on localhost:1234
```

In another terminal, try:

```bash
curl -i http://127.0.0.1:1234/
```

For a typical request, the response body should be:

```text
hello world
```

There is no separate routing or framework involved: the server checks the parsed request URI directly in `handleReq()`.

## Try the echo route

The intended echo route is:

```bash
curl -i --request POST --data 'hello from curl' http://127.0.0.1:1234/echo
```

The echo behavior depends on a complete request body and is still under development. If it does not behave as expected, that is a useful place to start debugging or improving the implementation.

## Run the learning socket example

The server and client in `learning_modules` use port `8080`.

Start the sample server:

```bash
npm run server
```

Then, in another terminal, start the sample client:

```bash
npm run client
```

The client expects to receive `Hello, World!\r\n` and prints whether the test passed.

## Available npm scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Runs `src/my_own_http_server.ts` with `ts-node` |
| `npm run server` | Runs the learning TCP server on port `8080` |
| `npm run client` | Runs the learning TCP client and connects to port `8080` |
| `npm test` | Starts Jest tests |

## How the server works

You do not need to understand every line at once. The main flow is:

1. `main()` creates a TCP listener on port `1234`.
2. `soAccept()` waits for a client connection.
3. `newConn()` wraps the Node.js socket and starts `serveClient()`.
4. `cutMessage()` keeps reading bytes until it finds the blank line that marks the end of an HTTP header.
5. `parseHTTPReq()` breaks the header into a request line and header fields.
6. `readerFromReq()` decides how to expose the request body to the request handler.
7. `handleReq()` chooses a body for the response.
8. `writeHTTPResp()` creates the HTTP response headers and sends the body over the socket.

For the main server, messages are exchanged as `Buffer` objects rather than ordinary JavaScript strings. This makes it easier to preserve raw bytes and understand the boundary between HTTP headers and a message body.

## Important pieces of the code

### TCP connection helpers

`TCPConn` wraps a Node.js socket and stores connection state, errors, whether the peer ended, and an optional pending reader.

`soRead()` waits for the next data event from the socket. `soWrite()` sends bytes and reports write errors. These helpers intentionally keep the HTTP code close to the socket API instead of hiding everything behind a framework.

### HTTP request parsing

`DynBuf` holds bytes that have arrived but are not yet processed. TCP data can arrive in awkward pieces, so the parser has to save leftover bytes and try again as more data arrives.

The parser currently validates basic header shape and supports the request formats it is designed to experiment with. It enforces an 8 KB header limit.

### Request bodies

`BodyReader` is a small interface with:

- `length`, the number of bytes available
- `read()`, an async function that returns the next available chunk

The implementation has support for fixed-length bodies through `readerFromConnLength()`. Chunked request encoding is not implemented yet.

### Responses

`writeHTTPResp()` adds a `Content-Length` header, writes the response header, and sends the response body. `encodeHTTPResp()` creates the wire-format HTTP response message.

For `/echo`, the request body reader is passed as the response body. For every other path, the server responds with `hello world\n`.

### Buffered writing

`createBufferedWriter()` shows how Node.js socket writes interact with the socket buffer:

- `write()` returns a promise for a write
- Node.js may report that the internal buffer is full
- `flush()` waits for a drain event or for the buffered data to finish

This is useful for learning about backpressure, even though the HTTP server does not currently use this helper as cleanly or consistently as it could.

## Project structure

```text
.
├── src/
│   └── my_own_http_server.ts  # Main raw TCP/HTTP server experiment
├── learning_modules/
│   ├── server.ts              # Small buffered socket server
│   └── client.ts              # Small socket client
├── socket.test.js             # Initial Jest experiments
├── babel.config.js            # Babel setup
├── jest.config.js             # Jest setup
├── tsconfig.json              # TypeScript compiler settings
└── package.json               # Scripts and dependencies
```

## Current limitations

This repository is in a learning stage. Some known gaps include:

- Not every HTTP/1.1 feature is implemented
- Chunked request and response encoding are unfinished
- Header lookup and request parsing contain bugs that can affect real requests
- HTTP status reasons are not fully mapped; responses may always use `OK` regardless of status
- Connection and socket error handling is incomplete
- The listening host and port in `main()` are currently hardcoded
- `Content-Length` validation is incomplete
- HTTP pipeline handling needs more testing
- The Jest test suite is an early experiment and is not a complete set of integration tests
- The project is not hardened against malformed or hostile network input

Because of these gaps, use the server locally and as a learning tool rather than exposing it to the public internet.

## Running tests

Jest is configured in the repository:

```bash
npm test
```

The existing tests include socket smoke tests and simple assertions. Some tests may require the server to be running and may need further cleanup before they can be treated as a reliable suite.

## Ideas for improvement

Good next steps for this project would be:

- Fix header lookup and header validation
- Parse `Content-Length` safely and reject duplicate or conflicting values
- Implement chunked transfer encoding
- Return the correct reason phrase for each HTTP status code
- Add a proper test server lifecycle for Jest
- Add tests for partial packets, keep-alive connections, and large bodies
- Separate parsing, connection handling, and request routing into smaller modules
- Support a configurable host and port
- Add request methods and useful routes beyond `/echo`
- Add graceful shutdown and better EOF handling

## Learning goals

This project is a practical way to explore:

- How sockets receive network data
- Why TCP packets do not correspond to HTTP messages
- Why parsers need to save partial messages
- How HTTP headers describe the following body
- How backpressure works in Node.js streams and sockets
- How a server can be built without a web framework

## License

The package currently lists ISC in `package.json`. Check the repository before relying on that license for redistribution or reuse.
