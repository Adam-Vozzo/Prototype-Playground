import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

export const root = fileURLToPath(new URL('../../../', import.meta.url))
const custom = process.env.THREE_NIGHTS_ARCADE_OUT
export const release = custom ? resolve(custom) : resolve(root, 'three-nights.local/Arcade')
export const captures = custom ? release + '-tests' : resolve(root, 'three-nights.local/arcade-tests')
