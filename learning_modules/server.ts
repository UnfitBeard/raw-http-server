import { rejects } from "assert";
import * as net from "net";
import { resolve } from "path";

type BufferedWriter = {
  write: (data: Buffer) => Promise<void>;
  flush: () => Promise<void>;
};

function createBufferedWriter(socket: net.Socket): BufferedWriter {
  // helper to wait for drain
  const waitForDrain = (): Promise<void> => {
    return new Promise((resolve) => {
      socket.once("drain", resolve);
    });
  };

  return {
    async write(data: Buffer) {
      return new Promise((resolve, reject) => {
        // handle potential errors
        const canContinue = socket.write(data, (err) => {
          if (err) {
            return reject(err);
          }

          resolve();
        });

        if (!canContinue) {
          console.log("[Buffer full] Waiting for drain event");
          socket.once("drain", resolve);
        }
      });
    },

    async flush(): Promise<void> {
      if (socket.writableLength > 0) {
        console.log("[Flush called] Waiting for current buffer to empty...");
        await waitForDrain();
      }

      console.log("[Flush Complete]");
    },
  };
}

let server = net.createServer((socket) => {
  console.log("Client connected. Wrapping socket in BufferedWriter.");

  const writer: BufferedWriter = createBufferedWriter(socket);

  (async () => {
    try {
      await writer.write(Buffer.from("Hello, "));
      await writer.write(Buffer.from("World!\r\n"));
      console.log("All writes scheduled successfully");
      await writer.flush();
      socket.end();
    } catch (error) {
      console.error("Error occured when writing:", error);
    }
  })();
});

server.listen(8080, "127.0.0.1", () => {
  console.log("Server listening for connections on port 8080.");
});
