const roomToken = window.location.hash.slice(1);
const elements = {
	copyButton: document.getElementById('copy-button'),
	emptyState: document.getElementById('empty-state'),
	fileCount: document.getElementById('file-count'),
	fileInput: document.getElementById('file-input'),
	fileList: document.getElementById('file-list'),
	filesPanel: document.getElementById('files-panel'),
	inviteLink: document.getElementById('invite-link'),
	linkRequired: document.getElementById('link-required'),
	message: document.getElementById('message'),
	networkInterface: document.getElementById('network-interface'),
	refreshButton: document.getElementById('refresh-button'),
	roomPanel: document.getElementById('room-panel'),
	storageLabel: document.getElementById('storage-label'),
	uploadPanel: document.getElementById('upload-panel'),
	uploadProgress: document.getElementById('upload-progress'),
};

function formatBytes(bytes) {
	if (bytes === 0) return '0 B';
	const units = ['B', 'KB', 'MB', 'GB', 'TB'];
	const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
	const value = bytes / 1024 ** index;
	return `${value < 10 && index > 0 ? value.toFixed(1) : Math.round(value)} ${units[index]}`;
}

function showMessage(message) {
	elements.message.textContent = message;
}

async function request(path, options = {}) {
	const response = await fetch(path, { credentials: 'same-origin', ...options });
	if (!response.ok) {
		let message = `Request failed (${response.status}).`;
		try {
			message = (await response.json()).error || message;
		} catch {
			// Keep the HTTP error message when the server does not return JSON.
		}
		throw new Error(message);
	}
	return response.json();
}

function renderFiles(files) {
	elements.fileList.replaceChildren();
	elements.emptyState.hidden = files.length > 0;
	elements.fileCount.textContent = `${files.length} ${files.length === 1 ? 'file' : 'files'}`;

	for (const file of files) {
		const row = document.createElement('article');
		row.className = 'file-row';
		const info = document.createElement('div');
		info.className = 'file-info';
		const name = document.createElement('p');
		name.className = 'file-name';
		name.textContent = file.name;
		const meta = document.createElement('p');
		meta.className = 'file-meta';
		meta.textContent = `${formatBytes(file.size)} · Added ${new Date(file.createdAt).toLocaleString()}`;
		info.append(name, meta);

		const download = document.createElement('a');
		download.className = 'download-link';
		download.href = `/api/files/${encodeURIComponent(file.id)}`;
		download.textContent = 'Download';
		download.setAttribute('aria-label', `Download ${file.name}`);
		row.append(info, download);
		elements.fileList.append(row);
	}
}

async function refreshFiles() {
	const result = await request('/api/files');
	renderFiles(result.files);
	const remainingBytes = Math.max(0, result.maxStorageBytes - result.storedBytes);
	elements.storageLabel.textContent = `${formatBytes(result.maxFileBytes)} max per file · ${formatBytes(remainingBytes)} room left`;
	elements.fileInput.disabled = result.files.length >= result.maxStoredFiles || remainingBytes === 0;
}

function uploadFile(file) {
	return new Promise((resolve, reject) => {
		const formData = new FormData();
		formData.append('file', file);
		const xhr = new XMLHttpRequest();
		xhr.open('POST', '/api/files');
		xhr.withCredentials = true;
		if (roomToken) xhr.setRequestHeader('X-Transfer-Token', roomToken);
		xhr.upload.addEventListener('progress', event => {
			if (event.lengthComputable) {
				const percent = Math.round((event.loaded / event.total) * 100);
				elements.uploadProgress.textContent = `Uploading ${file.name}: ${percent}%`;
			}
		});
		xhr.addEventListener('load', () => {
			if (xhr.status >= 200 && xhr.status < 300) return resolve();
			try {
				reject(new Error(JSON.parse(xhr.responseText).error || 'Upload failed.'));
			} catch {
				reject(new Error(`Upload failed (${xhr.status}).`));
			}
		});
		xhr.addEventListener('error', () => reject(new Error('Could not reach the parent host. Check that both devices are on the same local network.')));
		xhr.send(formData);
	});
}

async function handleSelectedFiles() {
	const selectedFiles = Array.from(elements.fileInput.files || []);
	elements.fileInput.value = '';
	showMessage('');
	try {
		for (const file of selectedFiles) {
			await uploadFile(file);
		}
		elements.uploadProgress.textContent = selectedFiles.length
			? `${selectedFiles.length} ${selectedFiles.length === 1 ? 'file' : 'files'} uploaded.`
			: '';
		await refreshFiles();
	} catch (error) {
		elements.uploadProgress.textContent = '';
		showMessage(error.message);
	}
}

async function initialize() {
	if (!roomToken) {
		elements.linkRequired.hidden = false;
		return;
	}
	try {
		await request('/api/session', {
			method: 'POST',
			headers: { 'X-Transfer-Token': roomToken },
		});
		elements.roomPanel.hidden = false;
		elements.uploadPanel.hidden = false;
		elements.filesPanel.hidden = false;
		const roomInfo = await request('/api/room-info');
		const currentAddress = window.location.hostname;
		for (const link of roomInfo.inviteLinks) {
			const option = document.createElement('option');
			option.value = link.url;
			option.textContent = `${link.interfaceName} · ${link.address}`;
			elements.networkInterface.append(option);
			if (link.address === currentAddress) option.selected = true;
		}
		if (!elements.networkInterface.options.length) {
			elements.inviteLink.value = `${window.location.origin}${window.location.pathname}#${roomToken}`;
		} else {
			elements.inviteLink.value = elements.networkInterface.value;
		}
		await refreshFiles();
	} catch (error) {
		elements.linkRequired.hidden = false;
		showMessage(error.message);
	}
}

elements.networkInterface.addEventListener('change', () => {
	elements.inviteLink.value = elements.networkInterface.value;
});
elements.fileInput.addEventListener('change', handleSelectedFiles);
elements.refreshButton.addEventListener('click', () => {
	refreshFiles().catch(error => showMessage(error.message));
});
elements.copyButton.addEventListener('click', async () => {
	try {
		await navigator.clipboard.writeText(elements.inviteLink.value);
		elements.copyButton.textContent = 'Copied';
		setTimeout(() => { elements.copyButton.textContent = 'Copy link'; }, 1800);
	} catch {
		elements.inviteLink.focus();
		elements.inviteLink.select();
		showMessage('Select and copy the room link above to share it.');
	}
});

initialize();
