import { Helmet } from 'react-helmet-async';
import { Download, HardDrive, Wifi } from 'lucide-react';
import { useState } from 'react';

const installerUrls = {
	'7': 'https://github.com/Laughing-wolf-gamer/OpenBeam-FileSharing/releases/latest/download/OpenBeam-Local-Transfer-Windows-7-Setup.exe',
	'10': 'https://github.com/Laughing-wolf-gamer/OpenBeam-FileSharing/releases/latest/download/OpenBeam-Local-Transfer-Setup.exe',
	'11': 'https://github.com/Laughing-wolf-gamer/OpenBeam-FileSharing/releases/latest/download/OpenBeam-Local-Transfer-Setup.exe',
};

export const LocalTransferPage = () => {
	const [windowsVersion, setWindowsVersion] = useState('10');

	return <>
		<Helmet>
			<title>OpenBeam Local Transfer | Offline LAN File Sharing</title>
			<meta
				name="description"
				content="Download OpenBeam Local Transfer for Windows. Host files on your PC and transfer them to nearby devices over Wi-Fi without internet."
			/>
		</Helmet>
		<main className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:py-20">
			<div className="mx-auto max-w-3xl text-center">
				<div className="mx-auto mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300">
					<Wifi className="h-7 w-7" aria-hidden="true" />
				</div>
				<p className="mb-3 text-sm font-bold uppercase tracking-[0.16em] text-blue-700 dark:text-blue-300">
					Nearby sharing, no internet required
				</p>
				<h1 className="text-4xl font-bold tracking-tight text-gray-900 dark:text-white sm:text-5xl">
					Transfer files over your local network
				</h1>
				<p className="mx-auto mt-5 max-w-2xl text-lg leading-8 text-gray-600 dark:text-gray-300">
					Use a Windows PC as the host. Other computers and handheld devices join from a browser and download directly from that PC.
				</p>
				<div className="mx-auto mt-8 max-w-xs text-left">
					<label htmlFor="windows-version" className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-200">
						Choose your Windows version
					</label>
					<select
						id="windows-version"
						value={windowsVersion}
						onChange={event => setWindowsVersion(event.target.value)}
						className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-gray-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-300 dark:border-gray-600 dark:bg-gray-800 dark:text-white"
					>
						<option value="7">Windows 7</option>
						<option value="10">Windows 10</option>
						<option value="11">Windows 11</option>
					</select>
				</div>
				<a
					href={installerUrls[windowsVersion]}
					className="mt-8 inline-flex items-center gap-3 rounded-xl bg-blue-700 px-6 py-4 font-semibold text-white shadow-lg transition hover:bg-blue-800 focus:outline-none focus:ring-4 focus:ring-blue-300 dark:focus:ring-blue-900"
				>
					<Download className="h-5 w-5" aria-hidden="true" />
					Download for Windows {windowsVersion}
				</a>
				<p className="mt-3 text-sm text-gray-500 dark:text-gray-400">
					{windowsVersion === '7' ? 'Legacy Windows 7 build · Child devices need only a browser' : 'Windows host app · Child devices need only a browser'}
				</p>
				{windowsVersion === '7' && (
					<p className="mx-auto mt-2 max-w-xl text-xs leading-5 text-amber-700 dark:text-amber-300">
						Windows 7 is no longer supported by Microsoft. This legacy build uses an older, unsupported Electron runtime; use it only on trusted private networks.
					</p>
				)}
				<p className="mx-auto mt-2 max-w-xl text-xs leading-5 text-gray-500 dark:text-gray-400">
					If the installer is unsigned, Windows may show a security warning. Download it only from the official OpenBeam release.
				</p>
			</div>

			<div className="mx-auto mt-14 grid max-w-4xl gap-5 md:grid-cols-3">
				<section className="rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-700 dark:bg-gray-800">
					<span className="text-sm font-bold text-blue-700 dark:text-blue-300">01</span>
					<h2 className="mt-3 text-lg font-semibold text-gray-900 dark:text-white">Install and open</h2>
					<p className="mt-2 text-sm leading-6 text-gray-600 dark:text-gray-300">Start the host app on the Windows PC that will store the files.</p>
				</section>
				<section className="rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-700 dark:bg-gray-800">
					<span className="text-sm font-bold text-blue-700 dark:text-blue-300">02</span>
					<h2 className="mt-3 text-lg font-semibold text-gray-900 dark:text-white">Share a local address</h2>
					<p className="mt-2 text-sm leading-6 text-gray-600 dark:text-gray-300">Choose the host’s Wi-Fi/LAN address and share the room link with trusted people nearby.</p>
				</section>
				<section className="rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-700 dark:bg-gray-800">
					<span className="text-sm font-bold text-blue-700 dark:text-blue-300">03</span>
					<h2 className="mt-3 text-lg font-semibold text-gray-900 dark:text-white">Upload and download</h2>
					<p className="mt-2 text-sm leading-6 text-gray-600 dark:text-gray-300">All devices must share the same Wi-Fi/LAN or parent hotspot. Files stay on the host PC.</p>
				</section>
			</div>

			<div className="mx-auto mt-8 flex max-w-4xl gap-4 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm leading-6 text-amber-950 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-100">
				<HardDrive className="mt-0.5 h-5 w-5 flex-none" aria-hidden="true" />
				<p>
					Only people with the room link can access its files. Use this on trusted private networks, allow the app through Windows Firewall on private networks only, and never expose its port to the public internet.
				</p>
			</div>
		</main>
	</>
};
