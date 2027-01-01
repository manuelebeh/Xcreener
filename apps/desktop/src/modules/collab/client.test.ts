import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { CollabWebSocketClient } from './client';

vi.mock('./api', () => ({ getCollabWsUrl: () => 'ws://test' }));

class FakeSocket extends EventTarget {
  static readonly OPEN = 1;
  static all: FakeSocket[] = [];
  readyState = 1;
  sent: string[] = [];
  constructor() {
    super();
    FakeSocket.all.push(this);
  }
  send(data: string) {
    this.sent.push(data);
  }
  close() {
    this.dispatchEvent(new Event('close'));
  }
  receive(message: unknown) {
    this.dispatchEvent(new MessageEvent('message', { data: JSON.stringify(message) }));
  }
}

beforeEach(() => {
  vi.useFakeTimers();
  FakeSocket.all = [];
  vi.stubGlobal('WebSocket', FakeSocket);
});
afterEach(() => vi.unstubAllGlobals());

it('stays disconnected once stopped', () => {
  const client = new CollabWebSocketClient();
  client.connect('a', 'token');
  client.disconnect();
  vi.advanceTimersByTime(10_000);
  expect(FakeSocket.all).toHaveLength(1);
});

it('reconnects when the connection drops by itself', () => {
  const client = new CollabWebSocketClient();
  client.connect('a', 'token');
  FakeSocket.all[0]?.close();
  vi.advanceTimersByTime(2000);
  expect(FakeSocket.all).toHaveLength(2);
});

it('ignores what a session that was left still sends', () => {
  const client = new CollabWebSocketClient();
  const received = vi.fn();
  client.onMessage(received);
  client.connect('a', 'token');
  client.connect('b', 'token');
  FakeSocket.all[0]?.receive({ type: 'from a' });
  expect(received).not.toHaveBeenCalled();
  FakeSocket.all[1]?.receive({ type: 'from b' });
  expect(received).toHaveBeenCalledWith({ type: 'from b' });
});
