import React, { useCallback, useEffect, useRef, useState } from "react";
import PropTypes from "prop-types";
import { useDispatch } from "react-redux";
import { toast } from "react-toastify";
import { ArrowUpTrayIcon, DocumentTextIcon, TrashIcon } from "@heroicons/react/24/outline";
import {
  DsButton,
  DsCard,
  DsDialog,
  DsDropzone,
  DsFileAttachment,
  DsIcon,
  DsInfoNote,
  DsSectionHeader,
} from "../../../../../DesignSystem";
import Skeleton from "../../../../../Utils/Skeleton";
import useServiceAction from "../hooks/useServiceAction";
import { deleteDocument, listDocuments, reportApiError, uploadDocument } from "../lib/managePgService";
import { fileExtension, formatBytes, formatDate } from "../lib/managePgUtils";

const MAX_DOC_MB = 10;
const ACCEPTED = ["application/pdf", "image/jpeg", "image/png"];
const ACCEPT = ACCEPTED.join(",");
const GRID = "grid grid-cols-1 gap-[12px] md:grid-cols-2";

function docError(file) {
  if (!ACCEPTED.includes(file.type)) return "Only PDF, JPG or PNG files can be uploaded";
  if (file.size > MAX_DOC_MB * 1024 * 1024) return `File is ${formatBytes(file.size)}, max ${MAX_DOC_MB} MB`;
  return "";
}

const metaOf = (doc) =>
  [formatBytes(doc.size), fileExtension(doc.name), formatDate(doc.uploadedAt)].filter(Boolean).join(" · ");

let uploadSeq = 0;

/**
 * Documents tab (Figma 204:10064): optional storage for agreements, licences
 * and ID proofs. Files upload one by one with progress; a failed one stays in
 * the list with Retry. No backend yet: every call is a dummy.
 */
function DocumentsTab({ propertyId, canEdit }) {
  const dispatch = useDispatch();
  const inputRef = useRef(null);
  const [docs, setDocs] = useState([]);
  const [status, setStatus] = useState("loading");
  const [error, setError] = useState("");
  const [uploads, setUploads] = useState([]); // { key, file, progress, status, error }
  const [deleting, setDeleting] = useState(null);
  const [loadCount, setLoadCount] = useState(0);
  const deleteAction = useServiceAction();
  const controllers = useRef(new Map());

  useEffect(() => {
    let cancelled = false;
    setStatus("loading");
    listDocuments(propertyId)
      .then((list) => {
        if (cancelled) return;
        setDocs(list);
        setStatus("ready");
      })
      .catch((err) => {
        if (cancelled) return;
        setError(reportApiError(err, dispatch));
        setStatus("error");
      });
    return () => {
      cancelled = true;
    };
  }, [propertyId, dispatch, loadCount]);

  // Abort uploads still running when the tab closes.
  useEffect(() => {
    const running = controllers.current;
    return () => running.forEach((controller) => controller.abort());
  }, []);

  const patchUpload = useCallback(
    (key, changes) => setUploads((prev) => prev.map((item) => (item.key === key ? { ...item, ...changes } : item))),
    [],
  );

  const startUpload = (key, file) => {
    const controller = new AbortController();
    controllers.current.set(key, controller);
    patchUpload(key, { status: "uploading", progress: 0, error: "" });
    uploadDocument(propertyId, file, {
      signal: controller.signal,
      onProgress: (progress) => patchUpload(key, { progress }),
    })
      .then((doc) => {
        setUploads((prev) => prev.filter((item) => item.key !== key));
        setDocs((prev) => [doc, ...prev]);
        toast.success(`${file.name} uploaded`);
      })
      .catch((err) => {
        if (err?.name === "AbortError") return;
        patchUpload(key, { status: "error", error: reportApiError(err, dispatch) });
      })
      .finally(() => controllers.current.delete(key));
  };

  const addFiles = (files) => {
    files.forEach((file) => {
      uploadSeq += 1;
      const key = `upload-${uploadSeq}`;
      const problem = docError(file);
      setUploads((prev) => [
        ...prev,
        { key, file, progress: 0, status: problem ? "error" : "uploading", error: problem },
      ]);
      if (!problem) startUpload(key, file);
    });
  };

  const removeUpload = (key) => {
    controllers.current.get(key)?.abort();
    setUploads((prev) => prev.filter((item) => item.key !== key));
  };

  const confirmDelete = async () => {
    const target = deleting;
    const ok = await deleteAction.run(() => deleteDocument(propertyId, target), `${target.name} deleted`);
    if (ok) {
      setDocs((prev) => prev.filter((doc) => doc.id !== target.id));
      setDeleting(null);
    }
  };

  // DUMMY: replace with API — dummy documents have no stored file behind them.
  const openDoc = (doc) => {
    if (doc.url) window.open(doc.url, "_blank", "noopener,noreferrer");
    else toast.info("This file isn't stored yet. Document storage is coming soon.");
  };

  let body;
  if (status === "loading") {
    body = (
      <div className={GRID} aria-busy="true">
        {[0, 1, 2, 3].map((key) => (
          <Skeleton key={key} className="h-[62px] w-full" rounded="rounded-[10px]" />
        ))}
      </div>
    );
  } else if (status === "error") {
    body = (
      <div role="alert" className="flex flex-col items-center gap-[8px] py-[24px] text-center">
        <span className="text-[14px] font-medium leading-[20px] text-[color:var(--ds-text-default)]">
          Couldn&apos;t load documents
        </span>
        <span className="text-[13px] leading-[19px] text-[color:var(--ds-text-secondary)]">{error}</span>
        <DsButton onClick={() => setLoadCount((count) => count + 1)}>Retry</DsButton>
      </div>
    );
  } else {
    body = (
      <>
        {docs.length === 0 && uploads.length === 0 ? (
          <div className="flex flex-col items-center gap-[6px] py-[8px] text-center">
            <span className="text-[color:var(--ds-text-placeholder)]">
              <DsIcon src={DocumentTextIcon} size={24} />
            </span>
            <span className="text-[14px] font-medium leading-[20px] text-[color:var(--ds-text-default)]">
              No documents yet
            </span>
          </div>
        ) : (
          <ul className={`m-0 list-none p-0 ${GRID}`}>
            {uploads.map((item) => (
              <li key={item.key} className="min-w-0">
                <DsFileAttachment
                  name={item.file.name}
                  status={item.status}
                  progress={item.progress}
                  error={item.error}
                  onCancel={() => removeUpload(item.key)}
                  onRetry={docError(item.file) ? undefined : () => startUpload(item.key, item.file)}
                />
              </li>
            ))}
            {docs.map((doc) => (
              <li key={doc.id} className="min-w-0">
                <DsFileAttachment
                  name={doc.name}
                  meta={metaOf(doc)}
                  onPreview={() => openDoc(doc)}
                  onDownload={() => openDoc(doc)}
                  onDelete={canEdit ? () => setDeleting(doc) : undefined}
                />
              </li>
            ))}
          </ul>
        )}
        {canEdit && (
          <DsDropzone
            title="Drop files here or browse"
            hint={`PDF, JPG or PNG · up to ${MAX_DOC_MB} MB each`}
            accept={ACCEPT}
            onFiles={addFiles}
          />
        )}
      </>
    );
  }

  return (
    <>
      <DsInfoNote title="Optional document storage">
        Keep PG documents in one place for quick access. Uploading documents is not mandatory.
      </DsInfoNote>
      <DsCard className="flex w-full min-w-0 flex-col gap-[16px] px-[24px] py-[20px]">
        <DsSectionHeader
          title="Documents"
          description="Agreements, licences and ID proofs for this property."
          divider
          action={
            canEdit && (
              <DsButton onClick={() => inputRef.current?.click()} disabled={status !== "ready"}>
                <DsIcon src={ArrowUpTrayIcon} size={16} />
                Upload
              </DsButton>
            )
          }
        />
        {body}
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPT}
          multiple
          tabIndex={-1}
          aria-hidden="true"
          className="hidden"
          onChange={(event) => {
            const files = Array.from(event.target.files || []);
            event.target.value = "";
            if (files.length) addFiles(files);
          }}
        />
      </DsCard>

      {deleting && (
        <DsDialog
          title={`Delete ${deleting.name}?`}
          description="The file is removed from this property for everyone. This can't be undone."
          icon={TrashIcon}
          tone="danger"
          confirmLabel="Delete"
          danger
          busy={deleteAction.busy}
          onClose={() => !deleteAction.busy && setDeleting(null)}
          onConfirm={confirmDelete}
        />
      )}
    </>
  );
}

DocumentsTab.propTypes = {
  propertyId: PropTypes.string.isRequired,
  canEdit: PropTypes.bool,
};

export default DocumentsTab;
