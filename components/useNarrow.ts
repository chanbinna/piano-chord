"use client";
import { useEffect, useState } from "react";

/** 폰 화면(600px 이하)인지 */
export default function useNarrow(q = "(max-width: 600px)") {
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia(q);
    const on = () => setNarrow(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, [q]);
  return narrow;
}
