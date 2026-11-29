import { useCallback, useEffect, useState } from "react";
import {
  defaultCoverSrc,
  readCoverPhotoId,
  readDefaultCover,
  saveCoverPhotoId,
  saveDefaultCover,
} from "../lib/defaultCovers";

/**
 * Cover choices for one property: the default cover shown while it has no photo
 * (cover-1 until one is chosen) and the gallery photo picked as the cover
 * ("" = the first photo).
 */
export default function useDefaultCover(hostelId) {
  const [key, setKey] = useState(() => readDefaultCover(hostelId));
  const [photoId, setPhotoId] = useState(() => readCoverPhotoId(hostelId));

  // Property switched: read that property's own choices.
  useEffect(() => {
    setKey(readDefaultCover(hostelId));
    setPhotoId(readCoverPhotoId(hostelId));
  }, [hostelId]);

  const choose = useCallback(
    (next) => {
      saveDefaultCover(hostelId, next);
      setKey(next);
    },
    [hostelId],
  );

  const choosePhoto = useCallback(
    (id) => {
      saveCoverPhotoId(hostelId, id);
      setPhotoId(id);
    },
    [hostelId],
  );

  return { key, src: defaultCoverSrc(key), choose, photoId, choosePhoto };
}
