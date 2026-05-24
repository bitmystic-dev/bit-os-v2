/**
 * Music library stored in Firestore at users/{uid}/library/{trackId}.
 * Uploads go to Firebase Storage at users/{uid}/music/{trackId}/{filename}.
 */
import { useEffect, useState } from "react";
import {
  collection, deleteDoc, doc, onSnapshot, setDoc,
} from "firebase/firestore";
import { ref as storageRef, uploadBytesResumable, getDownloadURL, deleteObject } from "firebase/storage";
import { getFbDb, getFbStorage } from "@/lib/firebase";
import type { Track } from "./player";

export function useLibrary(userId: string | null) {
  const [tracks, setTracks] = useState<Track[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!userId) { setTracks([]); setLoading(false); return; }
    setLoading(true);
    const col = collection(getFbDb(), "users", userId, "library");
    const unsub = onSnapshot(col, (snap) => {
      const ts: Track[] = snap.docs.map((d) => d.data() as Track).sort((a, b) => b.addedAt - a.addedAt);
      setTracks(ts);
      setLoading(false);
    }, (e) => { console.error("[library]", e); setLoading(false); });
    return () => unsub();
  }, [userId]);

  return { tracks, loading };
}

export async function addUrlTrack(userId: string, url: string, title?: string, artist?: string): Promise<Track> {
  const id = crypto.randomUUID();
  const track: Track = {
    id, title: title?.trim() || guessTitleFromUrl(url),
    artist: artist?.trim() || undefined,
    source: "url", ref: url, addedAt: Date.now(),
  };
  await setDoc(doc(getFbDb(), "users", userId, "library", id), track);
  return track;
}

export async function deleteTrack(userId: string, track: Track) {
  await deleteDoc(doc(getFbDb(), "users", userId, "library", track.id));
  if (track.source === "upload") {
    try {
      const sref = storageRef(getFbStorage(), `users/${userId}/music/${track.id}`);
      await deleteObject(sref).catch(() => {});
    } catch {}
  }
}

export function uploadAudioTrack(
  userId: string,
  file: File,
  onProgress?: (p: number) => void,
): Promise<Track> {
  return new Promise((resolve, reject) => {
    const id = crypto.randomUUID();
    const safe = file.name.replace(/[^a-z0-9._-]/gi, "_");
    const path = `users/${userId}/music/${id}/${safe}`;
    const ref = storageRef(getFbStorage(), path);
    const task = uploadBytesResumable(ref, file, { contentType: file.type || "audio/mpeg" });
    task.on(
      "state_changed",
      (s) => onProgress?.(s.bytesTransferred / s.totalBytes),
      reject,
      async () => {
        try {
          const url = await getDownloadURL(task.snapshot.ref);
          const track: Track = {
            id, title: file.name.replace(/\.[^.]+$/, ""),
            source: "upload", ref: url, addedAt: Date.now(),
          };
          await setDoc(doc(getFbDb(), "users", userId, "library", id), track);
          resolve(track);
        } catch (e) { reject(e); }
      },
    );
  });
}

function guessTitleFromUrl(u: string): string {
  try {
    const p = new URL(u).pathname.split("/").pop() || u;
    return decodeURIComponent(p.replace(/\.[^.]+$/, ""));
  } catch { return u; }
}
