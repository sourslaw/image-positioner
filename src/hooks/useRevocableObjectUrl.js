import { useCallback, useEffect, useState } from "react";

export function useRevocableObjectUrl() {
  const [url, setUrlState] = useState("");

  const setUrl = useCallback((nextUrl) => {
    setUrlState((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return nextUrl;
    });
  }, []);

  const setFromFile = useCallback(
    (file) => {
      if (!file) return;
      setUrl(URL.createObjectURL(file));
    },
    [setUrl]
  );

  const clear = useCallback(() => {
    setUrl("");
  }, [setUrl]);

  useEffect(() => {
    return () => {
      if (url) URL.revokeObjectURL(url);
    };
  }, [url]);

  return { url, setUrl, setFromFile, clear };
}
