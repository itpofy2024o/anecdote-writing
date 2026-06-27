import React from "react";
import ReactPlayer from "react-player";

interface VideoViewerProps {
    src:string;
}

const VideoPlayer:React.FC<VideoViewerProps>=({src})=>{
    return (
        <>
            <div style={{width:"100%",height:"100%"}}>
                <ReactPlayer url={src} controls width="100%" height="100%" />
            </div>
        </>
    );
};

export default VideoPlayer;