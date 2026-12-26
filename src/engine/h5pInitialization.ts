let queue = Promise.resolve();

export function queueH5PInitialization(load: () => Promise<void>) {
  queue = queue.then(load);
}
