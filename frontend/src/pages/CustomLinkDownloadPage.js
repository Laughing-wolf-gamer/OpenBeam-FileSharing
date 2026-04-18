import { useEffect, useState, useCallback, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Clock } from 'lucide-react';
import { motion } from 'framer-motion';
import { tryDecryptFile, tryDownloadFile } from '../store-slice/upload-slice';
import { BASE_URL, CLIENT_URL } from '../config';
import SEOManager from '../hooks/SEOManager';
import LoadingSpinner from '../components/overlays/LoadingSpinner';
import NetworkStatusPopup from '../components/ui/NetworkStatusPopup';
import { useExpirationCountdown } from '../hooks/useExpirationCountdown';
import DownloadCard from '../components/download/DownloadCard';
import NotFoundSection from '../components/download/NotFoundSection';
import { useToast } from '../hooks/use-toast';

export default function CustomLinkDownloadPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { toast } = useToast();

  const { isLoading, downloadingFile, error } = useSelector(state => state.uploads);
  const [resolvedId, setResolvedId] = useState(null);

  // Resolve slug to fileId
  useEffect(() => {
    let abort = false;
    async function resolve() {
      try {
        const res = await fetch(`${BASE_URL}/downloads/custom/${encodeURIComponent(slug)}`);
        if (!res.ok) throw new Error(`Resolve failed (${res.status})`);
        const data = await res.json();
        if (!abort) {
          setResolvedId(data.fileId);
          dispatch(tryDownloadFile(data.fileId));
        }
      } catch (e) {
        toast({
          title: "Error",
          description: "Invalid or expired custom link",
          variant: "destructive",
        });
        navigate('/upload', { replace: true });
      }
    }
    if (slug) resolve();
    return () => { abort = true; };
  }, [slug, dispatch, navigate, toast]);

  // Reuse DownloadPage logic in lightweight form
  const [share, setShare] = useState(null);
  const expirationText = useExpirationCountdown(downloadingFile?.expiresAt);
  const [password, setPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [isPasswordCorrect, setIsPasswordCorrect] = useState(false);
  const memoizedShare = useMemo(() => downloadingFile, [downloadingFile]);

  useEffect(() => {
    setShare(memoizedShare);
    if (memoizedShare && !memoizedShare.encrypted) setIsUnlocked(true);
  }, [memoizedShare]);

  useEffect(() => {
    setIsPasswordCorrect(downloadingFile?.encrypted ? false : true);
  }, [downloadingFile]);

  useEffect(() => {
    if (error) setPasswordError(error);
  }, [error]);

  const unlockFiles = useCallback(async () => {
    if (!share || !share.encrypted || isPasswordCorrect) return;
    try {
      const response = await dispatch(tryDecryptFile({ id: resolvedId, password })).unwrap();
      if (response?.data?.unlocked) {
        setIsPasswordCorrect(true);
        toast({
          title: "Success",
          description: "File unlocked successfully!",
          variant: "success",
        });
      } else {
        setIsPasswordCorrect(false);
        toast({
          title: "Warning",
          description: "Invalid Password!",
          variant: "destructive",
        });
      }
    } catch {
      setIsPasswordCorrect(downloadingFile?.encrypted ? false : true);
      toast({
        title: "Error",
        description: "Failed to decrypt file",
        variant: "destructive",
      });
    }
  }, [share, isPasswordCorrect, dispatch, resolvedId, password, downloadingFile, toast]);

  if (isLoading && !resolvedId) return <LoadingSpinner />;
  if (!resolvedId && !downloadingFile) return <NotFoundSection navigate={navigate} />;

  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <NetworkStatusPopup />
      <SEOManager
	  	pageType='webpage'
        title={`Download Your File – Openbeam`}
        description={`Securely download your files with Openbeam. No registration required.`}
        keywords={`file download, secure file transfer, Openbeam`}
        canonical={`${CLIENT_URL}/c/${slug}`}
      />
      <div className={`fixed top-2 left-0 w-full z-50 flex justify-center`}>
        <div className="w-full flex justify-center items-center py-3 px-2 sm:py-4 sm:px-0">
          <span className="text-base sm:text-xl font-bold text-primary-700 dark:text-primary-400 bg-primary-100 dark:bg-primary-900 rounded-lg px-3 sm:px-6 py-2 shadow w-full max-w-xs sm:max-w-md text-center">
            <Clock className="h-5 w-5 inline-block mr-2 align-middle" />
            {expirationText}
          </span>
        </div>
      </div>
      {isLoading ? (
        <LoadingSpinner />
      ) : !share ? (
        <NotFoundSection navigate={navigate} />
      ) : (
        <div className="w-full max-w-xl mx-auto px-2 sm:px-0">
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
            <DownloadCard
              isUnlocked={isUnlocked}
              isPasswordCorrect={isPasswordCorrect}
              share={share}
              encrypted={share?.encrypted}
              unlockTime={null}
              unlockCountdown={''}
              password={password}
              setPassword={setPassword}
              passwordError={passwordError}
              unlockFiles={unlockFiles}
              requiredAccess={false}
              isAccessVerified={true}
              otpSentAccess={false}
              requestAccess={() => {}}
              requestAccessLoading={false}
              accessOtp={''}
              setAccessOtp={() => {}}
              verifyAccessOtp={() => {}}
              accessOtpError={''}
              otp={''}
              formatHtmlWithImageResize={(html) => html}
              downloadProgress={0}
              // Reuse DownloadPage’s chunk download by navigating: keep user on same page (they can click Download)
              downloadInChunk={() => navigate(`/download/${resolvedId}`, { replace: true })}
              expirationText={expirationText}
            />
          </motion.div>
        </div>
      )}
    </div>
  );
}