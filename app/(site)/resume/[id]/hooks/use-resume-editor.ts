"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ApiError } from "@/lib/http";
import {
  changeResumeTemplate,
  fetchResume,
  importResumeProfile,
  renameResume,
  rollbackResume,
  saveResumeDraft,
  saveResumeVersion,
} from "@/lib/services/resume";
import {
  normalizePresentation,
  normalizeResumeData,
  type ResumeData,
  type ResumeDetail,
  type ResumePresentation,
} from "@/lib/types/resume";

export type SaveStatus = "saved" | "dirty" | "saving" | "error" | "conflict" | "readonly";

/**
 * 编辑器的唯一状态容器：草稿、展示设置、自动保存与冲突都在这里。
 * 任何“会读服务端数据再写回”的操作（换模板、导入、存版本、回退）都先 flush，
 * 否则版本快照会落后于用户眼前的草稿。
 */
export function useResumeEditor(id: string) {
  const [detail, setDetail] = useState<ResumeDetail | null>(null);
  const [data, setDataState] = useState<ResumeData | null>(null);
  const [presentation, setPresentationState] = useState<ResumePresentation | null>(null);
  const [revision, setRevision] = useState(0);
  const [status, setStatus] = useState<SaveStatus>("saved");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saveError, setSaveError] = useState("");
  const [conflict, setConflict] = useState(false);

  const dataRef = useRef<ResumeData | null>(null);
  const presentationRef = useRef<ResumePresentation | null>(null);
  const revisionRef = useRef(0);
  const editableRef = useRef(false);
  const loadedRef = useRef(false);
  const dirtyRef = useRef(false);
  const savingRef = useRef(false);
  const needsResaveRef = useRef(false);
  const conflictRef = useRef(false);
  const skipDirtyRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  const saveRef = useRef<() => Promise<boolean>>(async () => true);
  const savingPromiseRef = useRef<Promise<boolean> | null>(null);

  const applyRemote = useCallback((next: ResumeDetail) => {
    const nextData = normalizeResumeData(next.data);
    const nextPresentation = normalizePresentation(next.presentation);
    skipDirtyRef.current = true;
    dirtyRef.current = false;
    conflictRef.current = false;
    revisionRef.current = next.revision;
    dataRef.current = nextData;
    presentationRef.current = nextPresentation;
    editableRef.current = next.editable;
    loadedRef.current = true;
    setDetail(next);
    setDataState(nextData);
    setPresentationState(nextPresentation);
    setRevision(next.revision);
    setStatus(next.editable ? "saved" : "readonly");
    setConflict(false);
    setSaveError("");
  }, []);

  const load = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError("");
    try {
      applyRemote(await fetchResume(id));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "读取简历失败。");
    } finally {
      setLoading(false);
    }
  }, [id, applyRemote]);

  useEffect(() => {
    void (async () => {
      await load();
    })();
  }, [load]);

  const saveNow = useCallback(async (): Promise<boolean> => {
    if (conflictRef.current) return false;
    if (!dirtyRef.current || !editableRef.current) return true;
    if (savingRef.current) {
      // 已有请求在途：等它落库后再判断，否则换模板/存版本会读到旧快照
      const pending = savingPromiseRef.current;
      if (!pending) return true;
      const ok = await pending;
      if (!ok) return false;
      if (dirtyRef.current && !conflictRef.current) return saveRef.current();
      return true;
    }
    savingRef.current = true;
    clearTimeout(timerRef.current);
    setStatus("saving");
    setSaveError("");

    const task = (async (): Promise<boolean> => {
      try {
        const snapshot = {
          data: dataRef.current,
          presentation: presentationRef.current,
          revision: revisionRef.current,
        };
        if (!snapshot.data || !snapshot.presentation) return true;
        const next = await saveResumeDraft(id, {
          data: snapshot.data,
          presentation: snapshot.presentation,
          revision: snapshot.revision,
        });
        revisionRef.current = next.revision;
        setRevision(next.revision);
        setDetail((prev) =>
          prev
            ? {
                ...prev,
                revision: next.revision,
                versionCount: next.versionCount,
                draftDirty: next.draftDirty,
                quota: next.quota,
                photoUrl: next.photoUrl,
                updateTime: next.updateTime,
                editable: next.editable,
              }
            : next,
        );
        const changedDuringSave =
          dataRef.current !== snapshot.data || presentationRef.current !== snapshot.presentation;
        if (changedDuringSave) {
          dirtyRef.current = true;
          setStatus("dirty");
          needsResaveRef.current = true;
        } else {
          dirtyRef.current = false;
          setStatus("saved");
        }
        return true;
      } catch (cause) {
        if (cause instanceof ApiError && cause.status === 409) {
          conflictRef.current = true;
          setConflict(true);
          setStatus("conflict");
          return false;
        }
        if (cause instanceof ApiError && cause.status === 403) {
          editableRef.current = false;
          setDetail((prev) => (prev ? { ...prev, editable: false } : prev));
          setStatus("readonly");
          setSaveError(cause.message);
          return false;
        }
        setStatus("error");
        setSaveError(cause instanceof Error ? cause.message : "保存失败。");
        return false;
      } finally {
        savingRef.current = false;
        if (needsResaveRef.current && dirtyRef.current && !conflictRef.current) {
          needsResaveRef.current = false;
          timerRef.current = setTimeout(() => {
            void saveRef.current();
          }, 800);
        }
      }
    })();

    savingPromiseRef.current = task;
    try {
      return await task;
    } finally {
      savingPromiseRef.current = null;
    }
  }, [id]);

  useEffect(() => {
    saveRef.current = saveNow;
  }, [saveNow]);

  useEffect(() => {
    if (!data || !presentation) return;
    if (skipDirtyRef.current) {
      skipDirtyRef.current = false;
      return;
    }
    if (!loadedRef.current || !editableRef.current || conflictRef.current) return;
    dirtyRef.current = true;
    setStatus("dirty");
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      void saveRef.current();
    }, 800);
    return () => clearTimeout(timerRef.current);
  }, [data, presentation]);

  // 有未保存修改时离开页面先拦一次；站内跳转由调用方显式 flush
  useEffect(() => {
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (!dirtyRef.current) return;
      event.preventDefault();
      event.returnValue = "";
    };
    // 切到后台/锁屏时也尽量把草稿送出去，别等下一次输入
    const onVisibility = () => {
      if (document.visibilityState === "hidden" && dirtyRef.current) {
        void saveRef.current();
      }
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      clearTimeout(timerRef.current);
      window.removeEventListener("beforeunload", onBeforeUnload);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  const updateData = useCallback((updater: (prev: ResumeData) => ResumeData) => {
    setDataState((prev) => {
      if (!prev) return prev;
      const next = updater(prev);
      dataRef.current = next;
      return next;
    });
  }, []);

  const updatePresentation = useCallback(
    (updater: (prev: ResumePresentation) => ResumePresentation) => {
      setPresentationState((prev) => {
        if (!prev) return prev;
        const next = updater(prev);
        presentationRef.current = next;
        return next;
      });
    },
    [],
  );

  const requireFlush = useCallback(async () => {
    const saved = await saveNow();
    if (!saved) {
      throw new Error(conflictRef.current ? "请先处理保存冲突" : "还有修改未保存，请稍后重试");
    }
  }, [saveNow]);

  const rename = useCallback(
    async (title: string) => {
      const next = await renameResume(id, title);
      setDetail((prev) => (prev ? { ...prev, title: next.title, updateTime: next.updateTime } : next));
    },
    [id],
  );

  const changeTemplate = useCallback(
    async (templateId: string) => {
      await requireFlush();
      applyRemote(await changeResumeTemplate(id, templateId));
    },
    [id, requireFlush, applyRemote],
  );

  const importSections = useCallback(
    async (sections: string[]) => {
      await requireFlush();
      applyRemote(await importResumeProfile(id, sections));
    },
    [id, requireFlush, applyRemote],
  );

  const saveVersion = useCallback(
    async (summary?: string) => {
      await requireFlush();
      applyRemote(await saveResumeVersion(id, summary));
    },
    [id, requireFlush, applyRemote],
  );

  const rollback = useCallback(
    async (versionNo: number) => {
      await requireFlush();
      applyRemote(await rollbackResume(id, versionNo));
    },
    [id, requireFlush, applyRemote],
  );

  const reload = useCallback(async () => {
    conflictRef.current = false;
    dirtyRef.current = false;
    await load();
  }, [load]);

  return {
    detail,
    data,
    presentation,
    revision,
    status,
    loading,
    error,
    saveError,
    conflict,
    updateData,
    updatePresentation,
    rename,
    changeTemplate,
    importSections,
    saveVersion,
    rollback,
    saveNow,
    reload,
  };
}
