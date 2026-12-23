import {parentPort,workerData} from 'node:worker_threads'
import {renderMessage} from './core.js'
parentPort.postMessage(renderMessage(workerData.source,workerData.htmlOnly))
