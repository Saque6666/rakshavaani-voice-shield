'use strict';
const crypto = require('node:crypto');
/**
 * Minimal RFC 6455 WebSocket server framing — zero dependencies, so the
 * project runs with `node src/server.js` and no npm install. Handles the
 * subset Conversation Relay needs: text frames (incl. fragmentation),
 * ping/pong, close. Client frames are masked per spec; server frames are not.
 */
const GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';
function acceptKey(key) { return crypto.createHash('sha1').update(key + GUID).digest('base64'); }
function encodeFrame(text) {
  const data = Buffer.from(text); const len = data.length;
  let head;
  if (len < 126) { head = Buffer.from([0x81, len]); }
  else if (len < 65536) { head = Buffer.alloc(4); head[0] = 0x81; head[1] = 126; head.writeUInt16BE(len, 2); }
  else { head = Buffer.alloc(10); head[0] = 0x81; head[1] = 127; head.writeBigUInt64BE(BigInt(len), 2); }
  return Buffer.concat([head, data]);
}
function encodeControl(opcode, payload = Buffer.alloc(0)) {
  return Buffer.concat([Buffer.from([0x80 | opcode, payload.length]), payload]);
}
/** Incremental decoder: push chunks, get complete messages [{opcode, text}]. */
class FrameDecoder {
  constructor() { this.buf = Buffer.alloc(0); this.frag = []; }
  push(chunk) {
    this.buf = Buffer.concat([this.buf, chunk]); const out = [];
    for (;;) {
      if (this.buf.length < 2) break;
      const b0 = this.buf[0], b1 = this.buf[1];
      const fin = !!(b0 & 0x80), opcode = b0 & 0x0f, masked = !!(b1 & 0x80);
      let len = b1 & 0x7f, off = 2;
      if (len === 126) { if (this.buf.length < off + 2) break; len = this.buf.readUInt16BE(off); off += 2; }
      else if (len === 127) { if (this.buf.length < off + 8) break; len = Number(this.buf.readBigUInt64BE(off)); off += 8; }
      const maskLen = masked ? 4 : 0;
      if (this.buf.length < off + maskLen + len) break;
      let payload = this.buf.subarray(off + maskLen, off + maskLen + len);
      if (masked) { const mask = this.buf.subarray(off, off + 4);
        payload = Buffer.from(payload.map((byte, i) => byte ^ mask[i % 4])); }
      this.buf = this.buf.subarray(off + maskLen + len);
      if (opcode === 0x0 || opcode === 0x1 || opcode === 0x2) {
        this.frag.push(payload);
        if (fin) { out.push({ opcode: 0x1, text: Buffer.concat(this.frag).toString('utf8') }); this.frag = []; }
      } else out.push({ opcode, payload });
    }
    return out;
  }
}
function upgrade(req, socket, onMessage) {
  const key = req.headers['sec-websocket-key'];
  if (!key) { socket.destroy(); return null; }
  socket.write(['HTTP/1.1 101 Switching Protocols','Upgrade: websocket','Connection: Upgrade',
    `Sec-WebSocket-Accept: ${acceptKey(key)}`,'',''].join('\r\n'));
  const dec = new FrameDecoder();
  const send = obj => { if (!socket.destroyed) socket.write(encodeFrame(JSON.stringify(obj))); };
  socket.on('data', async chunk => {
    for (const frame of dec.push(chunk)) {
      if (frame.opcode === 0x1) { try { await onMessage(JSON.parse(frame.text), send); } catch { /* ignore malformed */ } }
      else if (frame.opcode === 0x9) socket.write(encodeControl(0xA, frame.payload));
      else if (frame.opcode === 0x8) { socket.write(encodeControl(0x8)); socket.end(); }
    }
  });
  socket.on('error', () => socket.destroy());
  socket.on('end', () => socket.end()); // peer half-closed: answer with FIN so no socket leaks after a call
  return send;
}
module.exports = { acceptKey, encodeFrame, FrameDecoder, upgrade };
