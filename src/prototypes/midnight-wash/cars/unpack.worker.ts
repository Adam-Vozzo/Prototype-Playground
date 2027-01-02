import { unpack } from './unpack';

const me = self as unknown as { onmessage: ((e: MessageEvent<string>) => void) | null; postMessage(m: unknown, pass?: Transferable[]): void };
me.onmessage = async (e) => { try { const raw = await unpack(e.data); me.postMessage({ raw }, [raw.data.buffer as ArrayBuffer]); } catch (err) { me.postMessage({ wrong: String(err) }); } };
