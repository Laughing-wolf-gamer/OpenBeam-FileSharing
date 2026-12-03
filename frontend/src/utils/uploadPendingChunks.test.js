import { uploadPendingChunks } from './uploadPendingChunks';

test('keeps up to three requests in flight, skipping saved chunks and accepting out-of-order completion', async () => {
	const uploaded = new Set([1, 4]);
	const complete = new Map();
	const upload = jest.fn(chunk => new Promise(resolve => complete.set(chunk, resolve)));
	const transfer = uploadPendingChunks(6, uploaded, upload);
	expect(upload.mock.calls).toEqual([[0], [2], [3]]);

	complete.get(3)();
	await Promise.resolve();
	expect(upload.mock.calls).toEqual([[0], [2], [3], [5]]);

	complete.get(5)();
	complete.get(2)();
	complete.get(0)();
	await transfer;
});

test('waits for in-flight chunks to be saved after a failure and resumes only missing chunks', async () => {
	const uploaded = new Set();
	const requests = new Map();
	const error = new Error('Retries exhausted');
	const upload = jest.fn(async chunk => {
		await new Promise((resolve, reject) => requests.set(chunk, { resolve, reject }));
		uploaded.add(chunk);
	});
	const transfer = uploadPendingChunks(5, uploaded, upload);
	const settled = jest.fn();
	const result = transfer.catch(settled);
	requests.get(0).reject(error);
	await Promise.resolve();
	await Promise.resolve();
	expect(settled).not.toHaveBeenCalled();

	requests.get(1).resolve();
	requests.get(2).resolve();
	await result;
	expect(settled).toHaveBeenCalledWith(error);
	expect(upload.mock.calls).toEqual([[0], [1], [2]]);

	const resume = jest.fn().mockResolvedValue(undefined);
	await uploadPendingChunks(5, uploaded, resume);
	expect(resume.mock.calls).toEqual([[0], [3], [4]]);
});
