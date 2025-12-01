import { error } from "console";
import * as net from "net";
const PORT = 8080;
const HOST = "127.0.0.1";

const client = new net.Socket();
const receivedData: Buffer[] = [];

client.connect(PORT, HOST, () => {
  console.log(`CLIENT connected to ${HOST}:${PORT}`);
});

client.on("data", (data: Buffer) => {
  console.log(`CLIENT: Received data chunk: ${data.toString().trim()}`);
  receivedData.push(data);
});

client.on("end", () => {
  console.log("Connection closed by server");

  // Combine all received chunks and verify message
  const fullMessage = Buffer.concat(receivedData).toString();
  console.log(`CLIENT: Full message received: ${fullMessage.trim()}`);

  // Assertion check
  if (fullMessage === "Hello, World!\r\n") {
    console.log(`TEST PASSED : Buffer worked correctly`);
  } else {
    console.error("TEST FAILED: Incoorrect data received.");
    process.exit(1);
  }
});

client.on("error", (err: any) => {
  console.error(`CLIENT: Connection error: ${err.message}`);
  process.exit(1);
});
