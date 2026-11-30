const { app, BrowserWindow, dialog } = require('electron');
const { createServer } = require('node:http');
const path = require('node:path');

let mainWindow;
let transferServer;
let isClosing = false;

if (!app.requestSingleInstanceLock()) {
	app.quit();
} else {
	app.on('second-instance', () => {
		if (!mainWindow) return;
		if (mainWindow.isMinimized()) mainWindow.restore();
		mainWindow.focus();
	});

	app.whenReady().then(startTransferHost).catch(error => {
		console.error('OpenBeam Local Transfer failed to start:', error);
		dialog.showErrorBox(
			'OpenBeam Local Transfer could not start',
			`${error.message}\n\nClose any other local-transfer process and try again.`,
		);
		app.quit();
	});
}

async function startTransferHost() {
	const { createLocalTransferApp } = await import('../server.js');
	const { app: transferApp, token } = await createLocalTransferApp({
		storageDirectory: process.env.LOCAL_TRANSFER_STORAGE || path.join(app.getPath('userData'), 'storage'),
	});
	transferServer = createServer(transferApp);
	await new Promise((resolve, reject) => {
		transferServer.once('error', reject);
		transferServer.listen(0, '0.0.0.0', resolve);
	});

	const port = transferServer.address().port;
	const localUrl = `http://127.0.0.1:${port}/#${token}`;
	mainWindow = new BrowserWindow({
		width: 1024,
		height: 800,
		minWidth: 720,
		minHeight: 620,
		title: 'OpenBeam Local Transfer',
		autoHideMenuBar: true,
		webPreferences: {
			contextIsolation: true,
			nodeIntegration: false,
			sandbox: true,
			webSecurity: true,
		},
	});
	mainWindow.removeMenu();
	mainWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
	mainWindow.webContents.on('will-navigate', (event, url) => {
		if (new URL(url).origin !== `http://127.0.0.1:${port}`) event.preventDefault();
	});
	mainWindow.on('closed', () => { mainWindow = null; });
	await mainWindow.loadURL(localUrl);
}

app.on('window-all-closed', () => app.quit());

app.on('before-quit', event => {
	if (!transferServer?.listening || isClosing) return;
	event.preventDefault();
	isClosing = true;
	transferServer.closeAllConnections();
	transferServer.close(() => app.quit());
});
