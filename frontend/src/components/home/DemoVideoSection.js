import React, { useRef, useEffect, useState } from 'react';
function DemoVideoSection({ src , onClick}) {
    const videoRef = useRef(null);
    const [isPlaying, setIsPlaying] = useState(false);
    useEffect(() => {
        const observer = new window.IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    setIsPlaying(true);
                } else {
                    setIsPlaying(false);
                }
            },
            { threshold: 0.5 }
        );
        if (videoRef.current) {
            observer.observe(videoRef.current);
        }
        return () => {
            if (videoRef.current) observer.unobserve(videoRef.current);
        };
    }, []);
    useEffect(() => {
        if (videoRef.current) {
            if (isPlaying) {
                videoRef.current.play();
            } else {
                videoRef.current.pause();
            }
        }
    }, [isPlaying]);
    return (
        <div className="aspect-w-16 aspect-video rounded-lg overflow-hidden shadow-lg bg-black">
            <video
                ref={videoRef}
				loop
                className="w-full h-full"
                muted
                controlsList="nodownload"
                onContextMenu={e => e.preventDefault()}
				onClick={onClick}
            >
                <source src={src} />
                Your browser does not support the video tag.
            </video>
        </div>
    );
}


export default DemoVideoSection;