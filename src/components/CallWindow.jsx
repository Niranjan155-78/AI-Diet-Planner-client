import React, { useEffect, useRef, useState } from "react";

const peerConfiguration = {
  iceServers: [{ urls: "stun:stun.l.google.com:19302" }],
};

export default function CallWindow({ socket, callId, peerName, isCaller, onClose }) {
  const localVideo = useRef(null);
  const remoteVideo = useRef(null);
  const peerConnection = useRef(null);
  const localStream = useRef(null);
  const queuedCandidates = useRef([]);
  const onCloseRef = useRef(onClose);
  const [error, setError] = useState("");
  const [microphoneEnabled, setMicrophoneEnabled] = useState(true);
  const [cameraEnabled, setCameraEnabled] = useState(true);
  const [soundNeedsActivation, setSoundNeedsActivation] = useState(false);

  onCloseRef.current = onClose;

  useEffect(() => {
    let active = true;
    let mediaReady = Promise.resolve();
    if (typeof RTCPeerConnection === "undefined") {
      setError("This browser does not support video calls.");
      return;
    }

    const connection = new RTCPeerConnection(peerConfiguration);
    peerConnection.current = connection;

    const showCallError = (message) => setError(message);

    const addQueuedCandidates = async () => {
      while (queuedCandidates.current.length && connection.remoteDescription) {
        await connection.addIceCandidate(queuedCandidates.current.shift());
      }
    };

    const handleOffer = async (event) => {
      if (event.callId !== callId || isCaller) return;
      try {
        if (!(await mediaReady)) return;
        await connection.setRemoteDescription(event.offer);
        await addQueuedCandidates();
        const answer = await connection.createAnswer();
        await connection.setLocalDescription(answer);
        socket.emit("call:answer", { callId, answer: connection.localDescription });
      } catch (callError) {
        console.error("Accept call offer error:", callError);
        showCallError(
          "Could not establish the call. Check your camera and microphone permissions.",
        );
      }
    };

    const handleAnswer = async (event) => {
      if (event.callId !== callId || !isCaller) return;
      try {
        await connection.setRemoteDescription(event.answer);
        await addQueuedCandidates();
      } catch (callError) {
        console.error("Set call answer error:", callError);
        showCallError("Could not establish the call.");
      }
    };

    const handleCandidate = async (event) => {
      if (event.callId !== callId) return;
      try {
        if (connection.remoteDescription) {
          await connection.addIceCandidate(event.candidate);
        } else {
          queuedCandidates.current.push(event.candidate);
        }
      } catch (callError) {
        console.error("Add call network candidate error:", callError);
      }
    };

    const handleEnded = (event) => {
      if (event.callId === callId) onCloseRef.current();
    };

    connection.onicecandidate = (event) => {
      if (event.candidate) {
        socket.emit("call:ice", { callId, candidate: event.candidate });
      }
    };
    connection.ontrack = (event) => {
      if (remoteVideo.current) {
        remoteVideo.current.srcObject = event.streams[0];
        remoteVideo.current.play()
          .then(() => setSoundNeedsActivation(false))
          .catch(() => setSoundNeedsActivation(true));
      }
    };

    socket.on("call:offer", handleOffer);
    socket.on("call:answer", handleAnswer);
    socket.on("call:ice", handleCandidate);
    socket.on("call:ended", handleEnded);

    const startCall = async () => {
      try {
        let stream;
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            audio: true,
            video: true,
          });
        } catch (videoError) {
          console.warn("Video unavailable; retrying with audio only:", videoError);
          stream = await navigator.mediaDevices.getUserMedia({
            audio: true,
            video: false,
          });
          setError("Camera unavailable. This call is audio-only.");
        }
        if (!active) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        localStream.current = stream;
        if (localVideo.current) localVideo.current.srcObject = stream;
        stream.getTracks().forEach((track) => connection.addTrack(track, stream));

        if (isCaller) {
          const offer = await connection.createOffer();
          await connection.setLocalDescription(offer);
          socket.emit("call:offer", { callId, offer: connection.localDescription });
        }
        return true;
      } catch (callError) {
        console.error("Start video call error:", callError);
        showCallError(
          "Could not access your camera or microphone. Allow browser permissions, then end the call and try again.",
        );
        return false;
      }
    };

    mediaReady = startCall();

    return () => {
      active = false;
      socket.off("call:offer", handleOffer);
      socket.off("call:answer", handleAnswer);
      socket.off("call:ice", handleCandidate);
      socket.off("call:ended", handleEnded);
      localStream.current?.getTracks().forEach((track) => track.stop());
      connection.close();
      peerConnection.current = null;
    };
  }, [callId, isCaller, socket]);

  const endCall = () => {
    socket.emit("call:end", { callId });
    onClose();
  };

  const toggleMicrophone = () => {
    const enabled = !microphoneEnabled;
    localStream.current?.getAudioTracks().forEach((track) => {
      track.enabled = enabled;
    });
    setMicrophoneEnabled(enabled);
  };

  const toggleCamera = () => {
    const enabled = !cameraEnabled;
    localStream.current?.getVideoTracks().forEach((track) => {
      track.enabled = enabled;
    });
    setCameraEnabled(enabled);
  };

  const enableRemoteSound = async () => {
    try {
      await remoteVideo.current?.play();
      setSoundNeedsActivation(false);
    } catch (playError) {
      console.error("Play remote call audio error:", playError);
      setError("Could not play call audio. Check your device volume and sound output.");
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-gray-950/90 p-4">
      <div className="w-full max-w-5xl rounded-2xl bg-gray-900 p-4 text-white shadow-2xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl font-semibold">Call with {peerName}</h2>
          <button
            type="button"
            onClick={endCall}
            className="rounded-lg bg-red-600 px-4 py-2 font-semibold hover:bg-red-700"
          >
            End call
          </button>
        </div>
        {error && <p className="mb-3 rounded bg-red-900 p-3">{error}</p>}
        <div className="grid gap-3 md:grid-cols-2">
          <video
            ref={remoteVideo}
            autoPlay
            playsInline
            className="aspect-video w-full rounded-lg bg-black object-cover"
            aria-label={`${peerName}'s video`}
          />
          <video
            ref={localVideo}
            autoPlay
            muted
            playsInline
            className="aspect-video w-full rounded-lg bg-black object-cover"
            aria-label="Your video"
          />
        </div>
        {soundNeedsActivation && (
          <button
            type="button"
            onClick={enableRemoteSound}
            className="mt-3 w-full rounded-lg bg-blue-600 px-4 py-2 font-semibold hover:bg-blue-700"
          >
            Tap to enable call sound
          </button>
        )}
        <div className="mt-4 flex justify-center gap-3">
          <button
            type="button"
            onClick={toggleMicrophone}
            className="rounded-lg bg-gray-700 px-4 py-2 hover:bg-gray-600"
          >
            {microphoneEnabled ? "Mute microphone" : "Unmute microphone"}
          </button>
          <button
            type="button"
            onClick={toggleCamera}
            className="rounded-lg bg-gray-700 px-4 py-2 hover:bg-gray-600"
          >
            {cameraEnabled ? "Turn camera off" : "Turn camera on"}
          </button>
        </div>
      </div>
    </div>
  );
}
