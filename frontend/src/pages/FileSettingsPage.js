import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate, useParams } from 'react-router-dom';
import { Clock, Copy, Download, ExternalLink, Eye, KeyRound, Lock, Save, Share2 } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Card, CardContent } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { useToast } from '../hooks/use-toast';
import { useAuth } from '../contexts/AuthContext';
import SEOManager from '../hooks/SEOManager';
import { CLIENT_URL, formatBytes } from '../config';
import { fetchOwnedUploadById, updateLifecycle } from '../store-slice/upload-slice';
import { hasSubscriptionFeature, SUBSCRIPTION_FEATURES } from '../utils/subscriptionEntitlements';

const toDateTimeLocal = (value) => {
    if (!value) return '';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '';
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return `${year}-${month}-${day}T${hours}:${minutes}`;
};

const toNumberOrNull = (value) => {
    if (value === '' || value === null || value === undefined) return null;
    const n = Number(value);
    return Number.isFinite(n) ? n : null;
};

const bumpExpiryByDays = (currentValue, days) => {
    const base = currentValue ? new Date(currentValue) : new Date();
    if (Number.isNaN(base.getTime())) return toDateTimeLocal(new Date(Date.now() + days * 86400000));
    base.setDate(base.getDate() + days);
    return toDateTimeLocal(base);
};

export const FileSettingsPage = () => {
    const { id } = useParams();
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const { toast } = useToast();
    const { user } = useAuth();

    const { currentFileSettings, isLoading } = useSelector((state) => state.uploads);

    const [expiresAt, setExpiresAt] = useState('');
    const [maxAccesses, setMaxAccesses] = useState('');
    const [deleteAfterDownload, setDeleteAfterDownload] = useState(false);

    const [isLocked, setIsLocked] = useState(false);
    const [unlockTime, setUnlockTime] = useState('');
    const [requiredAccess, setRequiredAccess] = useState(false);
    const [inactivityDays, setInactivityDays] = useState('');
    const [autoExtend, setAutoExtend] = useState(false);
    const [autoExtendThreshold, setAutoExtendThreshold] = useState('');
    const [autoExtendBy, setAutoExtendBy] = useState('1d');
    const [password, setPassword] = useState('');
    const [clearPassword, setClearPassword] = useState(false);

    const canUseAdvancedLifecycle = useMemo(() => (
        hasSubscriptionFeature(user, SUBSCRIPTION_FEATURES.FILE_LIFECYCLE_ADVANCED)
    ), [user]);

    const loadFile = useCallback(async () => {
        if (!id) return;
        try {
            await dispatch(fetchOwnedUploadById(id)).unwrap();
        } catch (error) {
            toast({
                title: 'Unable to Load File',
                description: error?.message || 'File could not be loaded.',
                variant: 'destructive',
            });
            navigate('/files');
        }
    }, [dispatch, id, navigate, toast]);

    useEffect(() => {
        loadFile();
    }, [loadFile]);

    useEffect(() => {
        if (!currentFileSettings) return;
        setExpiresAt(toDateTimeLocal(currentFileSettings.expiresAt));
        setMaxAccesses(currentFileSettings.maxAccesses ?? '');
        setDeleteAfterDownload(Boolean(currentFileSettings.deleteAfterDownload));

        setIsLocked(Boolean(currentFileSettings.isLocked));
        setUnlockTime(toDateTimeLocal(currentFileSettings.unlockTime));
        setRequiredAccess(Boolean(currentFileSettings.requiredAccess));
        setInactivityDays(currentFileSettings.inactivityDays ?? '');
        setAutoExtend(Boolean(currentFileSettings.autoExtend));
        setAutoExtendThreshold(currentFileSettings.autoExtendThreshold ?? '');
        setAutoExtendBy(currentFileSettings.autoExtendBy || '1d');
        setPassword('');
        setClearPassword(false);
    }, [currentFileSettings]);

    const handleCopy = useCallback(async (value) => {
        if (!value) return;
        try {
            await navigator.clipboard.writeText(value);
            toast({ title: 'Copied', description: 'Link copied to clipboard.', variant: 'success' });
        } catch (error) {
            toast({ title: 'Copy Failed', description: 'Could not copy link.', variant: 'warning' });
        }
    }, [toast]);

    const handleSave = useCallback(async () => {
        if (!id) return;

        const payload = {
            expiresAt: expiresAt ? new Date(expiresAt).toISOString() : null,
            maxAccesses: toNumberOrNull(maxAccesses),
            deleteAfterDownload,
        };

        const trimmedPassword = password.trim();
        if (trimmedPassword) {
            if (trimmedPassword.length < 4) {
                toast({
                    title: 'Weak Password',
                    description: 'Password must be at least 4 characters.',
                    variant: 'warning',
                });
                return;
            }
            payload.password = trimmedPassword;
            payload.encrypted = true;
        } else if (clearPassword) {
            payload.clearPassword = true;
            payload.encrypted = false;
        }

        if (canUseAdvancedLifecycle) {
            payload.isLocked = isLocked;
            payload.unlockTime = isLocked && unlockTime ? new Date(unlockTime).toISOString() : null;
            payload.requiredAccess = requiredAccess;
            payload.inactivityDays = toNumberOrNull(inactivityDays);
            payload.autoExtend = autoExtend;
            payload.autoExtendThreshold = autoExtend ? toNumberOrNull(autoExtendThreshold) : null;
            payload.autoExtendBy = autoExtendBy;
        }

        try {
            const response = await dispatch(updateLifecycle({ id, data: payload })).unwrap();
            if (response?.deleted) {
                toast({
                    title: 'File Removed',
                    description: response?.reason || 'File has been removed by lifecycle rules.',
                    variant: 'warning',
                });
                navigate('/files');
                return;
            }
            toast({ title: 'Saved', description: 'File settings updated successfully.', variant: 'success' });
            setPassword('');
            setClearPassword(false);
            await loadFile();
        } catch (error) {
            toast({
                title: 'Save Failed',
                description: error?.message || 'Unable to update file settings.',
                variant: 'destructive',
            });
        }
    }, [
        id,
        expiresAt,
        maxAccesses,
        deleteAfterDownload,
        canUseAdvancedLifecycle,
        isLocked,
        unlockTime,
        requiredAccess,
        inactivityDays,
        autoExtend,
        autoExtendThreshold,
        autoExtendBy,
        password,
        clearPassword,
        dispatch,
        navigate,
        toast,
        loadFile,
    ]);

    if (!currentFileSettings && isLoading) {
        return <div className="max-w-5xl mx-auto px-4 py-16 text-center text-gray-500">Loading file settings...</div>;
    }

    if (!currentFileSettings) {
        return (
            <div className="max-w-5xl mx-auto px-4 py-16 text-center">
                <p className="text-gray-600 dark:text-gray-400">File not found or no longer available.</p>
                <Button className="mt-4" onClick={() => navigate('/files')}>Back to My Files</Button>
            </div>
        );
    }

    return (
        <div className="bg-gray-50 dark:bg-gray-900 min-h-screen">
            <SEOManager
                pageType="webpage"
                title={`File Settings - ${currentFileSettings.filename}`}
                description="Manage file sharing, downloads, expiration, and advanced lifecycle controls."
                canonical={`${CLIENT_URL}/files/${id}/settings`}
            />

            <div className="max-w-5xl mx-auto px-4 py-10 sm:px-6 lg:px-8">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
                    <div>
                        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white">File Settings</h1>
                        <p className="text-sm text-gray-600 dark:text-gray-400">Update link status, expiry, downloads, and premium controls.</p>
                    </div>
                    <div className="flex gap-2">
                        <Button variant="outline" onClick={() => navigate('/files')}>Back</Button>
                        <Button leftIcon={<Save className="h-4 w-4" />} isLoading={isLoading} onClick={handleSave}>Save Changes</Button>
                    </div>
                </div>

                <Card className="mb-6">
                    <CardContent className="p-5">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <p className="text-xs uppercase tracking-wide text-gray-500">Filename</p>
                                <p className="font-semibold text-gray-900 dark:text-white break-all">{currentFileSettings.filename}</p>
                            </div>
                            <div>
                                <p className="text-xs uppercase tracking-wide text-gray-500">Size</p>
                                <p className="font-semibold text-gray-900 dark:text-white">{formatBytes(currentFileSettings.size || 0)}</p>
                            </div>
                            <div className="md:col-span-2">
                                <p className="text-xs uppercase tracking-wide text-gray-500">Share Link</p>
                                <div className="flex flex-col sm:flex-row gap-2 mt-1">
                                    <Input value={currentFileSettings.shareUrl || ''} readOnly fullWidth />
                                    <Button variant="outline" onClick={() => handleCopy(currentFileSettings.shareUrl)} leftIcon={<Copy className="h-4 w-4" />}>Copy</Button>
                                    <a href={`/share/${currentFileSettings.fileId}`} target="_blank" rel="noreferrer">
                                        <Button variant="outline" leftIcon={<ExternalLink className="h-4 w-4" />}>Open</Button>
                                    </a>
                                </div>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <Card className="lg:col-span-2">
                        <CardContent className="p-5">
                            <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Link Status</h2>

                            <Input
                                label="Expires At"
                                type="datetime-local"
                                value={expiresAt}
                                onChange={(e) => setExpiresAt(e.target.value)}
                            />
                            <div className="flex flex-wrap gap-2 mb-4 -mt-2">
                                <Button size="sm" variant="outline" onClick={() => setExpiresAt(bumpExpiryByDays(expiresAt, 1))}>+1 day</Button>
                                <Button size="sm" variant="outline" onClick={() => setExpiresAt(bumpExpiryByDays(expiresAt, 7))}>+7 days</Button>
                                <Button size="sm" variant="outline" onClick={() => setExpiresAt(bumpExpiryByDays(expiresAt, 30))}>+30 days</Button>
                            </div>

                            <Input
                                label="Maximum Accesses (shares + downloads)"
                                type="number"
                                min="1"
                                value={maxAccesses}
                                onChange={(e) => setMaxAccesses(e.target.value)}
                                helperText="Leave empty for unlimited accesses."
                            />

                            <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
                                <input
                                    type="checkbox"
                                    checked={deleteAfterDownload}
                                    onChange={(e) => setDeleteAfterDownload(e.target.checked)}
                                />
                                Delete file after first download
                            </label>

                            <div className="mt-5 rounded-md border border-gray-200 dark:border-gray-700 p-4">
                                <div className="flex items-center justify-between mb-2">
                                    <p className="text-sm font-semibold text-gray-800 dark:text-gray-100 flex items-center gap-2">
                                        <KeyRound className="h-4 w-4" /> Password Protection
                                    </p>
                                    <span className={`text-xs px-2 py-1 rounded-full ${currentFileSettings?.hasPassword ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300' : 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300'}`}>
                                        {currentFileSettings?.hasPassword ? 'Enabled' : 'Disabled'}
                                    </span>
                                </div>

                                <Input
                                    label={currentFileSettings?.hasPassword ? 'Set New Password' : 'Password'}
                                    type="password"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    placeholder={currentFileSettings?.hasPassword ? 'Leave blank to keep current password' : 'Enter password to protect this file'}
                                    helperText="Minimum 4 characters. Setting a password enables encrypted access for this file."
                                />

                                {currentFileSettings?.hasPassword && (
                                    <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300 -mt-1">
                                        <input
                                            type="checkbox"
                                            checked={clearPassword}
                                            onChange={(e) => setClearPassword(e.target.checked)}
                                            disabled={Boolean(password.trim())}
                                        />
                                        Remove existing password protection
                                    </label>
                                )}
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardContent className="p-5">
                            <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Activity</h2>
                            <div className="space-y-3 text-sm">
                                <div className="flex items-center justify-between">
                                    <span className="text-gray-600 dark:text-gray-400 flex items-center gap-2"><Share2 className="h-4 w-4" /> Shares</span>
                                    <span className="font-semibold text-gray-900 dark:text-white">{currentFileSettings.shareCount || 0}</span>
                                </div>
                                <div className="flex items-center justify-between">
                                    <span className="text-gray-600 dark:text-gray-400 flex items-center gap-2"><Download className="h-4 w-4" /> Downloads</span>
                                    <span className="font-semibold text-gray-900 dark:text-white">{currentFileSettings.downloadCount || 0}</span>
                                </div>
                                <div className="flex items-center justify-between">
                                    <span className="text-gray-600 dark:text-gray-400 flex items-center gap-2"><Eye className="h-4 w-4" /> Shared With</span>
                                    <span className="font-semibold text-gray-900 dark:text-white">{currentFileSettings.sharedWith || 0}</span>
                                </div>
                                <div className="flex items-center justify-between">
                                    <span className="text-gray-600 dark:text-gray-400 flex items-center gap-2"><Clock className="h-4 w-4" /> Last Access</span>
                                    <span className="font-semibold text-gray-900 dark:text-white">{currentFileSettings.lastAccessAt ? new Date(currentFileSettings.lastAccessAt).toLocaleString() : 'N/A'}</span>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                <Card className="mt-6">
                    <CardContent className="p-5">
                        <div className="flex items-center justify-between mb-4">
                            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Advanced Settings</h2>
                            {!canUseAdvancedLifecycle && (
                                <span className="text-xs rounded-full px-2 py-1 bg-yellow-100 text-yellow-800 dark:bg-yellow-900/40 dark:text-yellow-300">Premium</span>
                            )}
                        </div>

                        {!canUseAdvancedLifecycle && (
                            <div className="mb-4 rounded-md border border-yellow-300 bg-yellow-50 dark:bg-yellow-900/20 dark:border-yellow-800 p-3 text-sm text-yellow-900 dark:text-yellow-300 flex items-center justify-between gap-2">
                                <span className="flex items-center gap-2"><Lock className="h-4 w-4" /> Upgrade to unlock advanced lifecycle and access controls.</span>
                                <Button size="sm" variant="outline" onClick={() => navigate('/pricing')}>View Plans</Button>
                            </div>
                        )}

                        <div className={`grid grid-cols-1 md:grid-cols-2 gap-4 ${!canUseAdvancedLifecycle ? 'opacity-60 pointer-events-none' : ''}`}>
                            <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300 md:col-span-2">
                                <input type="checkbox" checked={isLocked} onChange={(e) => setIsLocked(e.target.checked)} />
                                Lock file until specific time
                            </label>

                            <Input
                                label="Unlock Time"
                                type="datetime-local"
                                value={unlockTime}
                                onChange={(e) => setUnlockTime(e.target.value)}
                                disabled={!isLocked}
                            />

                            <Input
                                label="Remove After Inactivity (days)"
                                type="number"
                                min="1"
                                value={inactivityDays}
                                onChange={(e) => setInactivityDays(e.target.value)}
                                helperText="Leave empty to disable inactivity removal."
                            />

                            <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300 md:col-span-2">
                                <input type="checkbox" checked={requiredAccess} onChange={(e) => setRequiredAccess(e.target.checked)} />
                                Require OTP access approval before viewing
                            </label>

                            <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300 md:col-span-2">
                                <input type="checkbox" checked={autoExtend} onChange={(e) => setAutoExtend(e.target.checked)} />
                                Auto-extend expiry when engagement rises
                            </label>

                            <Input
                                label="Auto-Extend Threshold (accesses)"
                                type="number"
                                min="1"
                                disabled={!autoExtend}
                                value={autoExtendThreshold}
                                onChange={(e) => setAutoExtendThreshold(e.target.value)}
                            />

                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Auto-Extend Duration</label>
                                <select
                                    className="w-full rounded-md border-gray-300 dark:border-gray-600 shadow-sm focus:border-primary-500 focus:ring-primary-500 dark:bg-gray-800 dark:text-white"
                                    value={autoExtendBy}
                                    disabled={!autoExtend}
                                    onChange={(e) => setAutoExtendBy(e.target.value)}
                                >
                                    <option value="1d">+1 day</option>
                                    <option value="2d">+2 days</option>
                                    <option value="7d">+7 days</option>
                                    <option value="30d">+30 days</option>
                                </select>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
};
