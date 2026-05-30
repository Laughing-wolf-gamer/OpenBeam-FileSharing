import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate, useParams } from 'react-router-dom';
import {
	ArchiveRestore,
	ArrowRight,
	Bell,
	CheckCircle2,
	Clock3,
	ExternalLink,
	FileText,
	FolderOpen,
	Link2,
	Lock,
	MessageSquare,
	Paperclip,
	Pin,
	Plus,
	Shield,
	Sparkles,
	Trash2,
	Upload,
	Users,
	Workflow,
	Layers3,
	AlertTriangle,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { useAuth } from '../contexts/AuthContext';
import { useSocket } from '../contexts/SocketContext';
import { useToast } from '../hooks/use-toast';
import SEOManager from '../hooks/SEOManager';
import { CLIENT_URL, formatBytes } from '../config';
import axiosInstance from '../utils/axiosInstance';
import logger from '../utils/logger.utils';
import { fetchAllUploads } from '../store-slice/upload-slice';

const defaultCreateForm = {
	name: '',
	description: '',
	brandColor: '#0ea5e9',
};

const WorkspaceBadge = ({ children, tone = 'slate' }) => {
	const tones = {
		slate: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200',
		cyan: 'bg-cyan-100 text-cyan-700 dark:bg-cyan-900/40 dark:text-cyan-300',
		amber: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300',
		emerald: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300',
		rose: 'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300',
	};

	return (
		<span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ${tones[tone] || tones.slate}`}>
			{children}
		</span>
	);
};

const statCardBase = 'rounded-2xl border border-white/60 bg-white/80 backdrop-blur-md shadow-[0_20px_60px_-20px_rgba(15,23,42,0.2)] dark:border-slate-700/60 dark:bg-slate-900/80';

export const WorkspacePage = () => {
	const { workspaceId, token } = useParams();
	const navigate = useNavigate();
	const dispatch = useDispatch();
	const { toast } = useToast();
	const { user } = useAuth();
	const { socket } = useSocket();

	const { files: myFiles = [], isLoading: uploadsLoading } = useSelector((state) => state.uploads || {});

	const [createForm, setCreateForm] = useState(defaultCreateForm);
	const [joinToken, setJoinToken] = useState('');
	const [workspaceList, setWorkspaceList] = useState([]);
	const [workspaceData, setWorkspaceData] = useState(null);
	const [workspaceMembers, setWorkspaceMembers] = useState([]);
	const [workspaceComments, setWorkspaceComments] = useState([]);
	const [workspaceActivity, setWorkspaceActivity] = useState([]);
	const [workspaceInvites, setWorkspaceInvites] = useState([]);
	const [inviteRole, setInviteRole] = useState('viewer');
	const [commentBody, setCommentBody] = useState('');
	const [commentTargetFileId, setCommentTargetFileId] = useState('');
	const [selectedSectionId, setSelectedSectionId] = useState('inbox');
	const [isLoading, setIsLoading] = useState(false);
	const [pageError, setPageError] = useState('');
	const [inviteUrl, setInviteUrl] = useState('');
	const [joinLinkInput, setJoinLinkInput] = useState('');
	const [storageQuota, setStorageQuota] = useState('');

	const isPremiumUser = useMemo(() => {
		if (!user) return false;
		if (user.role === 'admin' || user.role === 'superadmin') return true;
		return Boolean(user.hasActiveSubscription);
	}, [user]);

	const myWorkspaceIdSet = useMemo(() => new Set(workspaceList.map((workspace) => String(workspace._id || workspace.id))), [workspaceList]);

	const activeWorkspace = workspaceData;
	const activeFiles = useMemo(() => {
		if (!activeWorkspace?.files) return [];
		return [...activeWorkspace.files].sort((left, right) => {
			if (Boolean(left.workspacePinned) !== Boolean(right.workspacePinned)) return left.workspacePinned ? -1 : 1;
			return (left.workspaceOrderIndex || 0) - (right.workspaceOrderIndex || 0);
		});
	}, [activeWorkspace]);

	const pinnedFiles = useMemo(() => activeFiles.filter((file) => file.workspacePinned), [activeFiles]);
	const attachedFiles = useMemo(() => activeFiles.filter((file) => !file.workspacePinned), [activeFiles]);

	const loadWorkspaces = useCallback(async ({ silent = false } = {}) => {
		try {
			const response = await axiosInstance.get('/workspaces');
			setWorkspaceList(response.data?.workspaces || []);
		} catch (error) {
			logger.error('Workspace list load failed', error);
			if (!silent) {
				toast({
					title: 'Workspace load failed',
					description: error?.response?.data?.message || error.message || 'Could not load workspaces.',
					variant: 'destructive',
				});
			}
		}
	}, [toast]);

	const loadWorkspaceDetail = useCallback(async (id, { silent = false } = {}) => {
		if (!id) {
			setWorkspaceData(null);
			setWorkspaceMembers([]);
			setWorkspaceComments([]);
			setWorkspaceActivity([]);
			setWorkspaceInvites([]);
			return;
		}
		try {
			if (!silent) {
				setIsLoading(true);
			}
			const response = await axiosInstance.get(`/workspaces/${id}`);
			const workspacePayload = response.data?.workspace || null;
			const filesPayload = Array.isArray(response.data?.files) ? response.data.files : [];
			setWorkspaceData(workspacePayload ? { ...workspacePayload, files: filesPayload } : null);
			setWorkspaceMembers(response.data?.members || []);
			setWorkspaceComments(response.data?.comments || []);
			setWorkspaceActivity(response.data?.activity || []);
			setWorkspaceInvites(response.data?.invites || []);
			setInviteUrl(response.data?.workspace?.inviteUrl || response.data?.invites?.[0]?.inviteUrl || '');
			setStorageQuota(response.data?.workspace?.storageQuotaBytes ? String(response.data.workspace.storageQuotaBytes) : '');
		} catch (error) {
			logger.error('Workspace detail load failed', error);
			if (!silent) {
				setPageError(error?.response?.data?.message || error.message || 'Could not load workspace.');
				setWorkspaceData(null);
			}
		} finally {
			if (!silent) {
				setIsLoading(false);
			}
		}
	}, []);

	useEffect(() => {
		dispatch(fetchAllUploads({ page: 1, limit: 24 }));
	}, [dispatch]);

	useEffect(() => {
		loadWorkspaces();
	}, [loadWorkspaces, user]);

	useEffect(() => {
		loadWorkspaceDetail(workspaceId);
	}, [workspaceId, loadWorkspaceDetail]);

	useEffect(() => {
		if (!workspaceId || token) return;
		let disposed = false;
		let syncing = false;

		const syncWorkspace = async () => {
			if (disposed || syncing) return;
			if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
			syncing = true;
			try {
				await Promise.all([
					loadWorkspaceDetail(workspaceId, { silent: true }),
					loadWorkspaces({ silent: true }),
				]);
			} catch (error) {
				logger.warn('Workspace auto-sync skipped due to transient error', error);
			} finally {
				syncing = false;
			}
		};

		const intervalId = setInterval(syncWorkspace, 15000);
		const onFocus = () => {
			syncWorkspace();
		};
		const onVisibilityChange = () => {
			if (document.visibilityState === 'visible') {
				syncWorkspace();
			}
		};

		if (typeof window !== 'undefined') {
			window.addEventListener('focus', onFocus);
		}
		if (typeof document !== 'undefined') {
			document.addEventListener('visibilitychange', onVisibilityChange);
		}

		return () => {
			disposed = true;
			clearInterval(intervalId);
			if (typeof window !== 'undefined') {
				window.removeEventListener('focus', onFocus);
			}
			if (typeof document !== 'undefined') {
				document.removeEventListener('visibilitychange', onVisibilityChange);
			}
		};
	}, [workspaceId, token, loadWorkspaceDetail, loadWorkspaces]);

	useEffect(() => {
		if (!socket || !workspaceId) return;

		socket.emit('join-workspace', { workspaceId });
		const handleWorkspaceUpdated = async (event) => {
			const targetId = String(event?.workspaceId || '');
			if (targetId && targetId !== String(workspaceId)) return;
			await Promise.all([
				loadWorkspaceDetail(workspaceId, { silent: true }),
				loadWorkspaces({ silent: true }),
			]);
		};

		socket.on('workspace:updated', handleWorkspaceUpdated);

		return () => {
			socket.off('workspace:updated', handleWorkspaceUpdated);
			socket.emit('leave-workspace', { workspaceId });
		};
	}, [socket, workspaceId, loadWorkspaceDetail, loadWorkspaces]);

	useEffect(() => {
		const autoJoin = async () => {
			if (!token) return;
			try {
				setIsLoading(true);
				const response = await axiosInstance.post(`/workspaces/invites/${token}/join`);
				const joinedWorkspace = response.data?.workspace;
				toast({
					title: 'Workspace joined',
					description: 'You have joined the workspace successfully.',
					variant: 'success',
				});
				await loadWorkspaces();
				if (joinedWorkspace?._id) {
					navigate(`/workspace/${joinedWorkspace._id}`, { replace: true });
				} else {
					navigate('/workspace', { replace: true });
				}
			} catch (error) {
				toast({
					title: 'Join failed',
					description: error?.response?.data?.message || error.message || 'Unable to join workspace.',
					variant: 'destructive',
				});
				navigate('/workspace', { replace: true });
			} finally {
				setIsLoading(false);
			}
		};
		autoJoin();
	}, [token, loadWorkspaces, navigate, toast]);

	const handleCreateWorkspace = useCallback(async () => {
		if (!isPremiumUser) {
			toast({
				title: 'Premium required',
				description: 'Only premium users can create workspaces.',
				variant: 'warning',
			});
			return;
		}
		if (!createForm.name.trim()) {
			toast({
				title: 'Name required',
				description: 'Workspace name is required.',
				variant: 'warning',
			});
			return;
		}
		try {
			setIsLoading(true);
			const response = await axiosInstance.post('/workspaces', createForm);
			const createdWorkspace = response.data?.workspace;
			setInviteUrl(response.data?.inviteUrl || createdWorkspace?.inviteUrl || '');
			toast({
				title: 'Workspace created',
				description: 'Your temporary workspace is ready.',
				variant: 'success',
			});
			await loadWorkspaces();
			if (createdWorkspace?._id) {
				navigate(`/workspace/${createdWorkspace._id}`);
			}
		} catch (error) {
			toast({
				title: 'Create failed',
				description: error?.response?.data?.message || error.message || 'Could not create workspace.',
				variant: 'destructive',
			});
		} finally {
			setIsLoading(false);
		}
	}, [createForm, isPremiumUser, loadWorkspaces, navigate, toast]);

	const handleJoinWorkspace = useCallback(async () => {
		const tokenValue = joinToken.trim() || joinLinkInput.trim().split('/').filter(Boolean).pop();
		if (!tokenValue) return;
		try {
			setIsLoading(true);
			const response = await axiosInstance.post(`/workspaces/invites/${tokenValue}/join`);
			const joinedWorkspace = response.data?.workspace;
			toast({
				title: 'Joined workspace',
				description: 'Invite accepted successfully.',
				variant: 'success',
			});
			await loadWorkspaces();
			if (joinedWorkspace?._id) {
				navigate(`/workspace/${joinedWorkspace._id}`);
			}
		} catch (error) {
			toast({
				title: 'Join failed',
				description: error?.response?.data?.message || error.message || 'Could not join workspace.',
				variant: 'destructive',
			});
		} finally {
			setIsLoading(false);
		}
	}, [joinToken, joinLinkInput, loadWorkspaces, navigate, toast]);

	const handleAttachFile = useCallback(async (fileId) => {
		if (!workspaceId) return;
		try {
			setIsLoading(true);
			await axiosInstance.post(`/workspaces/${workspaceId}/files/${fileId}/attach`, {
				sectionId: selectedSectionId,
				workspacePinned: false,
				workspaceReviewStatus: 'needs-review',
			});
			await loadWorkspaceDetail(workspaceId);
			await loadWorkspaces();
			toast({
				title: 'File attached',
				description: 'The file now belongs to this workspace.',
				variant: 'success',
			});
		} catch (error) {
			toast({
				title: 'Attach failed',
				description: error?.response?.data?.message || error.message || 'Could not attach file.',
				variant: 'destructive',
			});
		} finally {
			setIsLoading(false);
		}
	}, [loadWorkspaceDetail, loadWorkspaces, selectedSectionId, toast, workspaceId]);

	const handleCreateComment = useCallback(async () => {
		if (!workspaceId || !commentBody.trim()) return;
		try {
			setIsLoading(true);
			await axiosInstance.post(`/workspaces/${workspaceId}/comments`, {
				fileId: commentTargetFileId || null,
				body: commentBody,
				annotation: { type: 'note', payload: {} },
			});
			setCommentBody('');
			await loadWorkspaceDetail(workspaceId);
			toast({
				title: 'Comment posted',
				description: 'Feedback was saved to the workspace.',
				variant: 'success',
			});
		} catch (error) {
			toast({
				title: 'Comment failed',
				description: error?.response?.data?.message || error.message || 'Could not post comment.',
				variant: 'destructive',
			});
		} finally {
			setIsLoading(false);
		}
	}, [commentBody, commentTargetFileId, loadWorkspaceDetail, toast, workspaceId]);

	const handleCreateInvite = useCallback(async () => {
		if (!workspaceId) return;
		try {
			setIsLoading(true);
			const response = await axiosInstance.post(`/workspaces/${workspaceId}/invites`, {
				roleOnJoin: inviteRole,
				expiresInDays: 7,
				maxUses: 0,
			});
			const nextInviteUrl = response.data?.invite?.inviteUrl || '';
			setInviteUrl(nextInviteUrl);
			await loadWorkspaceDetail(workspaceId);
			toast({
				title: 'Invite generated',
				description: 'Share the new workspace link with collaborators.',
				variant: 'success',
			});
		} catch (error) {
			toast({
				title: 'Invite failed',
				description: error?.response?.data?.message || error.message || 'Could not create invite.',
				variant: 'destructive',
			});
		} finally {
			setIsLoading(false);
		}
	}, [inviteRole, loadWorkspaceDetail, toast, workspaceId]);

	const handleArchive = useCallback(async () => {
		if (!workspaceId) return;
		try {
			setIsLoading(true);
			await axiosInstance.post(`/workspaces/${workspaceId}/archive`);
			await loadWorkspaceDetail(workspaceId);
			await loadWorkspaces();
			toast({ title: 'Workspace archived', description: 'Workspace is now read-only.', variant: 'warning' });
		} catch (error) {
			toast({
				title: 'Archive failed',
				description: error?.response?.data?.message || error.message || 'Could not archive workspace.',
				variant: 'destructive',
			});
		} finally {
			setIsLoading(false);
		}
	}, [loadWorkspaceDetail, loadWorkspaces, toast, workspaceId]);

	const handleRestore = useCallback(async () => {
		if (!workspaceId) return;
		try {
			setIsLoading(true);
			await axiosInstance.post(`/workspaces/${workspaceId}/restore`);
			await loadWorkspaceDetail(workspaceId);
			await loadWorkspaces();
			toast({ title: 'Workspace restored', description: 'Uploads and collaboration are back on.', variant: 'success' });
		} catch (error) {
			toast({
				title: 'Restore failed',
				description: error?.response?.data?.message || error.message || 'Could not restore workspace.',
				variant: 'destructive',
			});
		} finally {
			setIsLoading(false);
		}
	}, [loadWorkspaceDetail, loadWorkspaces, toast, workspaceId]);

	const handleDeleteWorkspace = useCallback(async () => {
		if (!workspaceId) return;
		const confirmed = window.confirm('Delete this workspace permanently? This will remove all workspace files and cannot be undone.');
		if (!confirmed) return;
		try {
			setIsLoading(true);
			await axiosInstance.delete(`/workspaces/${workspaceId}`);
			toast({
				title: 'Workspace deleted',
				description: 'Workspace and linked files were deleted.',
				variant: 'success',
			});
			setWorkspaceData(null);
			setWorkspaceMembers([]);
			setWorkspaceComments([]);
			setWorkspaceActivity([]);
			setWorkspaceInvites([]);
			await loadWorkspaces();
			navigate('/workspace');
		} catch (error) {
			toast({
				title: 'Delete failed',
				description: error?.response?.data?.message || error.message || 'Could not delete workspace.',
				variant: 'destructive',
			});
		} finally {
			setIsLoading(false);
		}
	}, [loadWorkspaces, navigate, toast, workspaceId]);

	const copyInvite = useCallback(async (value) => {
		if (!value) return;
		try {
			await navigator.clipboard.writeText(value);
			toast({ title: 'Copied', description: 'Invite link copied.', variant: 'success' });
		} catch (error) {
			toast({ title: 'Copy failed', description: 'Unable to copy invite link.', variant: 'destructive' });
		}
	}, [toast]);

	const activeWorkspaceStats = useMemo(() => {
		if (!activeWorkspace) {
			return [
				{ label: 'Workspaces', value: workspaceList.length, icon: Layers3 },
				{ label: 'Files', value: myFiles.length, icon: FolderOpen },
				{ label: 'Collaborators', value: 0, icon: Users },
				{ label: 'Storage', value: '0 B', icon: Shield },
			];
		}
		return [
			{ label: 'Files', value: activeWorkspace.filesCount || activeFiles.length || 0, icon: FolderOpen },
			{ label: 'Members', value: activeWorkspace.membersCount || workspaceMembers.length || 0, icon: Users },
			{ label: 'Comments', value: activeWorkspace.commentsCount || workspaceComments.length || 0, icon: MessageSquare },
			{ label: 'Storage', value: formatBytes(activeWorkspace.storageBytes || 0), icon: Shield },
		];
	}, [activeFiles.length, activeWorkspace, myFiles.length, workspaceComments.length, workspaceList.length, workspaceMembers.length]);

	const workspaceSections = activeWorkspace?.sections || [];
	const currentWorkspaceRoute = workspaceData?._id || workspaceId;
	const activeWorkspaceRole = useMemo(() => {
		const activeId = String(currentWorkspaceRoute || '');
		if (!activeId) return activeWorkspace?.role || null;
		const fromList = workspaceList.find((workspace) => String(workspace._id || workspace.id) === activeId);
		return fromList?.role || activeWorkspace?.role || null;
	}, [activeWorkspace?.role, currentWorkspaceRoute, workspaceList]);

	return (
	<div className="min-h-screen overflow-hidden bg-[radial-gradient(circle_at_top_left,_rgba(14,165,233,0.14),_transparent_28%),radial-gradient(circle_at_top_right,_rgba(245,158,11,0.12),_transparent_22%),linear-gradient(180deg,_#f8fafc_0%,_#eef6ff_100%)] dark:bg-[radial-gradient(circle_at_top_left,_rgba(34,197,94,0.12),_transparent_30%),linear-gradient(180deg,_#020617_0%,_#0f172a_100%)]">
		<SEOManager
			pageType="webpage"
			title="OpenBeam Workspace"
			description="Temporary collaborative workspace for file sharing, feedback, approvals, and organized review flows."
			canonical={`${CLIENT_URL}/workspace`}
		/>

		<div className="mx-auto max-w-[1800px] px-4 py-6 sm:px-6 lg:px-8">
			<div className="grid gap-6 xl:grid-cols-[300px_minmax(0,1fr)_340px]">

				{/* LEFT SIDEBAR */}
				<div className="space-y-6">
					<div className={`${statCardBase} sticky top-6 p-5`}>
						<div className="mb-6">
							<div className="flex items-center justify-between">
								<div>
									<p className="text-[11px] uppercase tracking-[0.24em] text-slate-500 dark:text-slate-400">
										OpenBeam Workspace
									</p>

									<h1 className="mt-1 text-2xl font-semibold text-slate-950 dark:text-white">
										Temporary team space
									</h1>
								</div>

								<WorkspaceBadge tone="cyan">
									Premium
								</WorkspaceBadge>
							</div>

							<p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
								Temporary collaborative workspace for creators,
								clients, reviewers, and asset delivery.
							</p>
						</div>

						<div className="space-y-4">
							<Input
								label="Workspace name"
								value={createForm.name}
								onChange={(e) =>
									setCreateForm((prev) => ({
										...prev,
										name: e.target.value,
									}))
								}
								placeholder="Client review sprint"
								fullWidth
							/>

							<Input
								label="Description"
								value={createForm.description}
								onChange={(e) =>
									setCreateForm((prev) => ({
										...prev,
										description: e.target.value,
									}))
								}
								placeholder="Short-term collaboration"
								fullWidth
							/>

							<div className="rounded-2xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-900">
								<label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
									Brand color
								</label>

								<div className="flex items-center gap-3">
									<input
										type="color"
										value={createForm.brandColor}
										onChange={(e) =>
											setCreateForm((prev) => ({
												...prev,
												brandColor: e.target.value,
											}))
										}
										className="h-12 w-16 rounded-xl border-0 bg-transparent"
									/>

									<div
										className="h-10 flex-1 rounded-xl"
										style={{
											background: createForm.brandColor,
										}}
									/>
								</div>
							</div>

							<Button
								fullWidth
								size="lg"
								onClick={handleCreateWorkspace}
								leftIcon={<Sparkles className="h-4 w-4" />}
							>
								Create Workspace
							</Button>

							<div className="border-t border-slate-200 pt-4 dark:border-slate-700">
								<p className="mb-3 text-sm font-semibold text-slate-900 dark:text-white">
									Join Workspace
								</p>

								<div className="space-y-3">
									<Input
										label="Invite token"
										value={joinToken}
										onChange={(e) =>
											setJoinToken(e.target.value)
										}
										placeholder="Paste token"
										fullWidth
									/>

									<Input
										label="Invite link"
										value={joinLinkInput}
										onChange={(e) =>
											setJoinLinkInput(e.target.value)
										}
										placeholder="https://..."
										fullWidth
									/>

									<Button
										variant="outline"
										fullWidth
										onClick={handleJoinWorkspace}
										leftIcon={<Link2 className="h-4 w-4" />}
									>
										Join Workspace
									</Button>
								</div>
							</div>
						</div>

						{!isPremiumUser && (
							<div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-900/40 dark:bg-amber-950/30">
								<div className="flex items-start gap-3">
									<AlertTriangle className="mt-0.5 h-5 w-5 text-amber-500" />

									<div>
										<p className="font-medium text-amber-900 dark:text-amber-200">
											Premium required
										</p>

										<p className="mt-1 text-sm text-amber-700 dark:text-amber-300">
											Workspace creation is premium-only,
											but anyone can join existing spaces.
										</p>
									</div>
								</div>
							</div>
						)}
					</div>
				</div>

				{/* CENTER CONTENT */}
				<div className="min-w-0 space-y-6">

					{/* HERO */}
					<div className={`${statCardBase} overflow-hidden`}>
						<div className="border-b border-slate-200 bg-gradient-to-br from-cyan-500/10 via-white to-emerald-500/10 px-6 py-6 dark:border-slate-700 dark:from-cyan-500/10 dark:via-slate-900 dark:to-emerald-500/10">
							<div className="flex flex-wrap items-start justify-between gap-4">
								<div className="min-w-0">
									<p className="text-[11px] uppercase tracking-[0.24em] text-slate-500 dark:text-slate-400">
										Workspace Dashboard
									</p>

									<h2 className="mt-2 truncate text-3xl font-bold text-slate-950 dark:text-white">
										{activeWorkspace?.name ||
											'No workspace selected'}
									</h2>

									<p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-slate-300">
										Temporary collaboration layer for
										reviewing, sharing, approvals, and live
										project coordination.
									</p>
								</div>

								<div className="flex flex-wrap gap-2">
									<WorkspaceBadge
										tone={
											activeWorkspace?.status ===
											'archived'
												? 'amber'
												: 'emerald'
										}
									>
										{activeWorkspace?.status || 'active'}
									</WorkspaceBadge>

									<WorkspaceBadge tone="slate">
										{workspaceMembers.length} members
									</WorkspaceBadge>

									<WorkspaceBadge tone="cyan">
										{formatBytes(
											activeWorkspace?.storageBytes || 0
										)}
									</WorkspaceBadge>
								</div>
							</div>

							<div className="mt-5 flex flex-wrap gap-3">
								<Button
									size="sm"
									onClick={() =>
										navigate(
											`/upload?workspaceId=${currentWorkspaceRoute}`
										)
									}
									leftIcon={<Upload className="h-4 w-4" />}
								>
									Upload Files
								</Button>

								<Button
									size="sm"
									variant="outline"
									onClick={() =>
										copyInvite(
											inviteUrl ||
												activeWorkspace?.inviteUrl
										)
									}
									leftIcon={<Link2 className="h-4 w-4" />}
								>
									Copy Invite
								</Button>
							</div>
						</div>

						{/* WORKSPACE CONTENT */}
						<div className="p-6">
							{isLoading && !activeWorkspace ? (
								<div className="rounded-2xl border border-dashed border-slate-300 p-12 text-center dark:border-slate-700">
									<div className="mx-auto h-12 w-12 animate-pulse rounded-full bg-cyan-500/20" />
									<p className="mt-4 text-sm text-slate-500 dark:text-slate-400">
										Loading workspace...
									</p>
								</div>
							) : activeWorkspace ? (
								<div className="space-y-6">

									{/* SECTIONS */}
									<div className="grid gap-4 lg:grid-cols-3">
										{workspaceSections.map((section) => (
											<div
												key={section.sectionId}
												className="group rounded-2xl border border-slate-200 bg-white p-4 transition-all hover:-translate-y-0.5 hover:shadow-lg dark:border-slate-700 dark:bg-slate-900"
											>
												<div className="flex items-center justify-between">
													<p className="font-semibold text-slate-900 dark:text-white">
														{section.name}
													</p>

													<div
														className="h-3 w-3 rounded-full"
														style={{
															backgroundColor:
																section.color,
														}}
													/>
												</div>

												<p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
													{section.isPinned
														? 'Pinned lane'
														: 'Review lane'}
												</p>
											</div>
										))}
									</div>

									{/* MAIN GRID */}
									<div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">

										{/* FILES + COMMENTS */}
										<div className="space-y-6">

											<Card className="overflow-hidden">
												<CardHeader className="border-b border-slate-200 dark:border-slate-700">
													<div className="flex items-center justify-between">
														<div>
															<CardTitle>
																Workspace Files
															</CardTitle>

															<CardDescription>
																Assets attached
																to this
																workspace.
															</CardDescription>
														</div>

														<Button
															size="sm"
															variant="outline"
															onClick={() => navigate(`/upload?workspaceId=${currentWorkspaceRoute}`)}
														>
															Upload
														</Button>
													</div>
												</CardHeader>

												<CardContent className="space-y-4 p-5">
													{pinnedFiles.length > 0 && (
														<div>
															<p className="mb-2 text-xs uppercase tracking-wide text-slate-500">Pinned</p>
															<div className="grid gap-3 md:grid-cols-2">
																{pinnedFiles.map((file) => (
																	<div key={file._id || file.fileId} className="rounded-xl border border-cyan-200/70 bg-cyan-50/70 p-4 dark:border-cyan-900/60 dark:bg-cyan-950/30">
																		<div className="flex items-start justify-between gap-3">
																			<div className="min-w-0">
																				<p className="truncate font-medium text-slate-900 dark:text-white">{file.filename}</p>
																				<p className="text-sm text-slate-600 dark:text-slate-300">{formatBytes(file.size || 0)}</p>
																			</div>
																			<Pin className="h-4 w-4 text-cyan-600" />
																		</div>
																	</div>
																))}
															</div>
														</div>
													)}

													<div>
														<p className="mb-2 text-xs uppercase tracking-wide text-slate-500">Workspace files</p>
														<div className="grid gap-3 md:grid-cols-2">
															{attachedFiles.length > 0 ? attachedFiles.map((file) => (
																<div key={file._id || file.fileId} className="rounded-2xl border border-slate-200 bg-white p-4 transition-all hover:shadow-md dark:border-slate-700 dark:bg-slate-900">
																	<div className="flex items-start justify-between gap-3">
																		<div className="min-w-0">
																			<p className="truncate font-medium text-slate-900 dark:text-white">{file.filename}</p>
																			<p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{formatBytes(file.size || 0)} • {file.workspaceReviewStatus || 'needs-review'}</p>
																		</div>
																		<Button size="sm" variant="outline" onClick={() => navigate(`/share/${file.fileId || file._id}`)}>
																			Open
																		</Button>
																	</div>
																</div>
															)) : (
																<div className="rounded-xl border border-dashed border-slate-300 p-5 text-center text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
																	No files attached yet. Upload files, then attach them to this workspace.
																</div>
															)}
														</div>
													</div>
												</CardContent>
											</Card>

											<Card>
												<CardHeader>
													<CardTitle>Comments</CardTitle>
													<CardDescription>Feedback and approvals for this workspace.</CardDescription>
												</CardHeader>
												<CardContent className="space-y-4">
													<Input
														label="Target file id"
														value={commentTargetFileId}
														onChange={(e) => setCommentTargetFileId(e.target.value)}
														placeholder="Optional file id for targeted feedback"
														fullWidth
													/>
													<textarea
														value={commentBody}
														onChange={(e) => setCommentBody(e.target.value)}
														rows={4}
														placeholder="Leave a note, approval, or pointer..."
														className="w-full rounded-xl border border-slate-300 bg-white p-3 text-sm text-slate-900 shadow-sm focus:border-cyan-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
													/>
													<div className="flex justify-end">
														<Button onClick={handleCreateComment} leftIcon={<MessageSquare className="h-4 w-4" />}>Post Comment</Button>
													</div>
													<div className="max-h-[360px] space-y-3 overflow-auto pr-1">
														{workspaceComments.length > 0 ? workspaceComments.map((comment) => (
															<div key={comment._id} className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-950">
																<div className="flex items-center justify-between gap-3">
																	<p className="font-medium text-slate-900 dark:text-white">{comment.authorId?.name || 'Collaborator'}</p>
																	<span className="text-xs text-slate-500 dark:text-slate-400">{new Date(comment.createdAt).toLocaleString()}</span>
																</div>
																<p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{comment.body}</p>
															</div>
														)) : (
															<div className="rounded-xl border border-dashed border-slate-300 p-5 text-center text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">No comments yet.</div>
														)}
													</div>
												</CardContent>
											</Card>
										</div>

										{/* RIGHT SIDEBAR */}
										<div className="space-y-6">

											<Card>
												<CardHeader>
													<CardTitle>
														Workspace Controls
													</CardTitle>
												</CardHeader>

												<CardContent className="space-y-3">
													<div className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-950">
														<p className="text-xs uppercase tracking-wide text-slate-500">Invite URL</p>
														<p className="mt-1 break-all text-sm text-slate-800 dark:text-slate-200">{inviteUrl || activeWorkspace?.inviteUrl || 'Create an invite to generate a link.'}</p>
														<div className="mt-3 flex gap-2">
															<Button variant="outline" size="sm" onClick={() => copyInvite(inviteUrl || activeWorkspace?.inviteUrl)} leftIcon={<Link2 className="h-4 w-4" />}>Copy</Button>
															<a href={inviteUrl || activeWorkspace?.inviteUrl || '#'} target="_blank" rel="noreferrer">
																<Button variant="ghost" size="sm" leftIcon={<ExternalLink className="h-4 w-4" />}>Open</Button>
															</a>
														</div>
													</div>

													<select value={inviteRole} onChange={(e) => setInviteRole(e.target.value)} className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white">
														<option value="viewer">Viewer</option>
														<option value="reviewer">Reviewer</option>
														<option value="uploader">Uploader</option>
														<option value="editor">Editor</option>
														<option value="admin">Admin</option>
													</select>

													<Button fullWidth variant="outline" onClick={handleCreateInvite} leftIcon={<Plus className="h-4 w-4" />}>
														Invite Members
													</Button>

													{activeWorkspace?.status === 'archived' ? (
														<Button fullWidth onClick={handleRestore} leftIcon={<ArchiveRestore className="h-4 w-4" />}>
															Restore Workspace
														</Button>
													) : (
														<Button fullWidth variant="outline" onClick={handleArchive} leftIcon={<Lock className="h-4 w-4" />}>
															Archive Workspace
														</Button>
													)}

													{activeWorkspaceRole === 'owner' && (
														<Button
															fullWidth
															variant="outline"
															onClick={handleDeleteWorkspace}
															leftIcon={<Trash2 className="h-4 w-4" />}
															className="border-rose-300 text-rose-700 hover:bg-rose-50 dark:border-rose-800 dark:text-rose-300 dark:hover:bg-rose-950/30"
														>
															Delete Workspace
														</Button>
													)}
												</CardContent>
											</Card>

											<Card>
												<CardHeader>
													<CardTitle>Attach Existing Uploads</CardTitle>
													<CardDescription>Attach files without re-uploading.</CardDescription>
												</CardHeader>
												<CardContent className="max-h-[300px] space-y-2 overflow-auto pr-1">
													{uploadsLoading ? (
														<div className="text-sm text-slate-500 dark:text-slate-400">Loading uploads...</div>
													) : myFiles.length > 0 ? myFiles.map((file) => (
														<div key={file._id || file.fileId} className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-950">
															<div className="min-w-0">
																<p className="truncate text-sm font-medium text-slate-900 dark:text-white">{file.filename}</p>
																<p className="text-xs text-slate-500 dark:text-slate-400">{formatBytes(file.size || 0)}</p>
															</div>
															<Button size="sm" variant="outline" onClick={() => handleAttachFile(file.fileId || file._id)} leftIcon={<Paperclip className="h-4 w-4" />}>
																Attach
															</Button>
														</div>
													)) : (
														<div className="rounded-xl border border-dashed border-slate-300 p-4 text-center text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">No uploads found. Upload a file first, then attach it here.</div>
													)}
												</CardContent>
											</Card>

											<Card>
												<CardHeader>
													<CardTitle>
														Activity
													</CardTitle>
												</CardHeader>

												<CardContent className="max-h-[320px] space-y-3 overflow-auto">
													{workspaceActivity.map(
														(entry) => (
															<div
																key={entry._id}
																className="rounded-xl border border-slate-200 p-3 dark:border-slate-700"
															>
																<p className="text-sm font-medium text-slate-900 dark:text-white">
																	{
																		entry.actionType
																	}
																</p>

																<p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
																	{new Date(
																		entry.createdAt
																	).toLocaleString()}
																</p>
															</div>
														)
													)}
												</CardContent>
											</Card>
										</div>
									</div>
								</div>
							) : (
								<div className="rounded-3xl border border-dashed border-slate-300 p-16 text-center dark:border-slate-700">
									<FolderOpen className="mx-auto h-14 w-14 text-cyan-500" />

									<h3 className="mt-5 text-3xl font-bold text-slate-900 dark:text-white">
										Create or join a workspace
									</h3>

									<p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-slate-600 dark:text-slate-300">
										Temporary collaboration spaces for
										files, feedback, approvals, and project
										handoffs.
									</p>

									<div className="mt-8 flex flex-wrap justify-center gap-3">
										<Button
											onClick={handleCreateWorkspace}
										>
											Create Workspace
										</Button>

										<Button
											variant="outline"
											onClick={handleJoinWorkspace}
										>
											Join Workspace
										</Button>
									</div>
								</div>
							)}
						</div>
					</div>
				</div>

				{/* RIGHT SIDEBAR DESKTOP */}
				<div className="hidden xl:block">
					<div className={`${statCardBase} sticky top-6 p-5`}>
						<div className="mb-5 flex items-center justify-between">
							<div>
								<p className="text-xs uppercase tracking-[0.22em] text-slate-500 dark:text-slate-400">
									Workspace List
								</p>

								<h3 className="mt-1 text-xl font-semibold text-slate-900 dark:text-white">
									Your Spaces
								</h3>
							</div>

							<WorkspaceBadge tone="amber">
								{workspaceList.length}
							</WorkspaceBadge>
						</div>

						<div className="space-y-3">
							{workspaceList.map((workspace) => {
								const id = workspace._id || workspace.id;

								const isActive =
									String(currentWorkspaceRoute) ===
									String(id);

								return (
									<button
										key={id}
										onClick={() =>
											navigate(`/workspace/${id}`)
										}
										className={`w-full rounded-2xl border p-4 text-left transition-all ${
											isActive
												? 'border-cyan-300 bg-cyan-50 dark:border-cyan-800 dark:bg-cyan-950/30'
												: 'border-slate-200 bg-white hover:border-cyan-200 dark:border-slate-700 dark:bg-slate-900'
										}`}
									>
										<p className="truncate font-medium text-slate-900 dark:text-white">
											{workspace.name}
										</p>

										<p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
											{workspace.filesCount || 0} files •{' '}
											{workspace.membersCount || 0}{' '}
											members
										</p>
									</button>
								);
							})}
						</div>
					</div>
				</div>
			</div>
		</div>
	</div>
);
};

export default WorkspacePage;
