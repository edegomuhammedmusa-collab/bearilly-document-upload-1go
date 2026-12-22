import { useRef, useState } from 'react';
import {
  CloudUpload, FileText, FileImage, X, CheckCircle2,
  AlertCircle, ArrowRight, UploadCloud
} from 'lucide-react';

type Status = 'Pending' | 'Uploading' | 'Completed' | 'Failed';
type UploadItem = { id: string; file: File; progress: number; status: Status };

const MAX_SIZE = 100 * 1024 * 1024;

function formatSize(bytes: number) {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function App() {
  const inputRef = useRef<HTMLInputElement>(null);
  const timers = useRef<Record<string, number>>({});
  const [items, setItems] = useState<UploadItem[]>([]);
  const [dragging, setDragging] = useState(false);
  const [notice, setNotice] = useState('');

  function addFiles(list: FileList | null) {
    if (!list) return;
    const incoming = Array.from(list);
    const rejected = incoming.filter(file => file.size > MAX_SIZE);
    const accepted = incoming.filter(file => file.size <= MAX_SIZE);

    setNotice(rejected.length
      ? `${rejected.length} file(s) exceed the 100 MB demo limit.`
      : '');
    setItems(current => [
      ...current,
      ...accepted.map(file => ({
        id: `${file.name}-${file.size}-${crypto.randomUUID()}`,
        file,
        progress: 0,
        status: 'Pending' as const,
      })),
    ]);
  }

  function remove(id: string) {
    window.clearInterval(timers.current[id]);
    delete timers.current[id];
    setItems(current => current.filter(item => item.id !== id));
  }

  function startUploads() {
    const pending = items.filter(item => item.status === 'Pending' || item.status === 'Failed');
    pending.forEach(item => {
      setItems(current => current.map(row =>
        row.id === item.id ? { ...row, status: 'Uploading', progress: 0 } : row
      ));
      timers.current[item.id] = window.setInterval(() => {
        setItems(current => current.map(row => {
          if (row.id !== item.id) return row;
          const progress = Math.min(row.progress + 10, 100);
          if (progress >= 100) {
            window.clearInterval(timers.current[item.id]);
            delete timers.current[item.id];
            return { ...row, progress: 100, status: 'Completed' };
          }
          return { ...row, progress, status: 'Uploading' };
        }));
      }, 180);
    });
    setNotice('Demo progress only — files are not sent to a server or stored.');
  }

  const allDone = items.length > 0 && items.every(item => item.status === 'Completed');
  const completed = items.filter(item => item.status === 'Completed').length;
  const canStart = items.some(item => item.status === 'Pending' || item.status === 'Failed');

  return (
    <main className="page-shell">
      <header className="topbar">
        <a className="brand" href="#" aria-label="Bearilly Creators home">
          <span className="brand-mark">b.</span><span>bearilly <b>creators</b></span>
        </a>
        <span className="preview-tag">FRONTEND PREVIEW</span>
      </header>

      <section className="content">
        <div className="eyebrow"><span className="eyebrow-line" /> PROJECT WORKSPACE</div>
        <h1>Bring your files<br /><em>together.</em></h1>
        <p className="intro">Upload the documents for your creative project. Keep everything organised in one place.</p>

        <div className="step-row">
          <span className="step-number">01</span>
          <div><strong>Document upload</strong><small>ADD YOUR PROJECT FILES</small></div>
          <span className="step-current">CURRENT STEP</span>
        </div>

        <section
          className={`dropzone ${dragging ? 'is-dragging' : ''}`}
          onDragOver={event => { event.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={event => { event.preventDefault(); setDragging(false); addFiles(event.dataTransfer.files); }}
        >
          <div className="upload-icon"><CloudUpload size={28} strokeWidth={1.6} /></div>
          <h2>Drop your files here</h2>
          <p>or <button className="text-button" onClick={() => inputRef.current?.click()}>browse your device</button></p>
          <span className="file-hint">PDF, DOC, DOCX, PNG, JPG · Up to 100 MB each</span>
          <input
            ref={inputRef}
            type="file"
            multiple
            accept=".pdf,.doc,.docx,.png,.jpg,.jpeg"
            className="visually-hidden"
            onChange={event => { addFiles(event.target.files); event.target.value = ''; }}
          />
        </section>

        <div className="list-heading">
          <div><h2>Your documents <span className="count">{items.length}</span></h2><p>Files selected for this project</p></div>
          <span className="completion">{completed} OF {items.length} COMPLETE</span>
        </div>

        {notice && <div className="notice"><AlertCircle size={15} />{notice}</div>}
        {items.length === 0 ? (
          <div className="empty-state"><FileText size={21} /><span>Your selected files will appear here.</span></div>
        ) : (
          <div className="file-list">
            {items.map(item => {
              const Icon = item.file.type.startsWith('image/') ? FileImage : FileText;
              return (
                <article className="file-card" key={item.id}>
                  <div className="file-icon"><Icon size={20} /></div>
                  <div className="file-info">
                    <div className="file-title">{item.file.name}</div>
                    <div className="file-meta">{formatSize(item.file.size)} <span>·</span> {item.status}</div>
                    <div className="progress-track"><div className={`progress-fill ${item.status === 'Completed' ? 'is-complete' : ''}`} style={{ width: `${item.progress}%` }} /></div>
                  </div>
                  <div className={`status-pill ${item.status.toLowerCase()}`}>
                    {item.status === 'Completed' ? <CheckCircle2 size={13} /> : item.status === 'Failed' ? <AlertCircle size={13} /> : null}
                    {item.status}
                  </div>
                  <button className="remove-button" aria-label={`Remove ${item.file.name}`} onClick={() => remove(item.id)}><X size={17} /></button>
                </article>
              );
            })}
          </div>
        )}

        <div className="actions">
          <button className="upload-button" disabled={!canStart} onClick={startUploads}><UploadCloud size={17} /> Start demo upload</button>
          <button className="continue-button" disabled={!allDone} onClick={() => setNotice('Demo complete. Connect the backend to continue with real project submission.')}>Continue <ArrowRight size={17} /></button>
        </div>
        <p className="fine-print">This is an interactive frontend demonstration. Upload progress is simulated; no files leave your device.</p>
      </section>

      <footer><span>BEARILLY CREATORS</span><span>MADE FOR CREATIVE WORK</span></footer>
    </main>
  );
}
