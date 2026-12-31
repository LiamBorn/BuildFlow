/**
 * Gives every server a test opens a port that is really its own.
 *
 * `listen(0)`, which is what supertest does for each request, listens on all addresses. macOS then also hands out a port that another
 * program holds on 127.0.0.1 alone, and that program gets the test's request: a 404 for a route that exists, a 401 for a login that is
 * fine, or no answer at all. Tried on 2026-12-31 with 400 held ports: more than 400 wrong answers in 17,000.
 *
 * So the port is taken on 127.0.0.1 itself. Not with `listen(0, "127.0.0.1")`: Node looks the address up first, and supertest reads
 * the port before that is done.
 */
import net from "node:net";

/** The part of Node's own socket handle that is used here. */
type Handle = { bind(address: string, port: number): number; close(): void };

const listen = net.Server.prototype.listen as (this: net.Server, ...args: unknown[]) => net.Server;

/** Node doesn't export the class of its handles, but every listening server has one. */
const probe = net.createServer();
listen.call(probe, 0);
const TcpHandle = (probe as unknown as { _handle: Handle })._handle.constructor as new (kind: number) => Handle;
probe.close();
const FOR_A_SERVER = 1;

net.Server.prototype.listen = function (this: net.Server, ...args: unknown[]) {
  if (args[0] === 0 && typeof args[1] !== "string") {
    const handle = new TcpHandle(FOR_A_SERVER);
    if (handle.bind("127.0.0.1", 0) !== 0) throw new Error("No free port on 127.0.0.1 for a test server");
    args[0] = handle;
  }
  return listen.apply(this, args);
} as typeof net.Server.prototype.listen;
