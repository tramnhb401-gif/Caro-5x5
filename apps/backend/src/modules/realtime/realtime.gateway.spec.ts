import {
  computeAcceptKey,
  decodeWsFrame,
  encodeWsFrame,
} from './infrastructure/ws-codec';

describe('ws-codec', () => {
  it('computes RFC 6455 Sec-WebSocket-Accept key correctly', () => {
    expect(computeAcceptKey('dGhlIHNhbXBsZSBub25jZQ==')).toBe(
      's3pPLMBiTxaQ9kYGzzhZRbK+xOo=',
    );
  });

  it('encodes and decodes text frames round-trip', () => {
    const msg = JSON.stringify({ event: 'room:move', payload: { moveIndex: 112 } });
    const frame = encodeWsFrame(msg, 0x1);
    const decoded = decodeWsFrame(frame);

    expect(decoded).not.toBeNull();
    expect(decoded?.opcode).toBe(0x1);
    expect(decoded?.payload.toString('utf8')).toBe(msg);
    expect(decoded?.bytesConsumed).toBe(frame.length);
  });
});
