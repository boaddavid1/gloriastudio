import React, { useState, useEffect, useContext } from 'react';
import { Certificate } from '@elearning/shared';
import { CertificateSvg } from './CertificateSvg';
import { Award, Printer, Copy, Check, X, ShieldCheck, ExternalLink } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { AuthContext } from '../../context/AuthContext';
import { getVerifyCertificatePath } from '../../utils/portalPaths';

interface CertificateModalProps {
  certificate: Certificate;
  isOpen: boolean;
  onClose: () => void;
}

export const CertificateModal: React.FC<CertificateModalProps> = ({
  certificate,
  isOpen,
  onClose,
}) => {
  const [copied, setCopied] = useState(false);
  const auth = useContext(AuthContext);
  const location = useLocation();

  // Editable/Preview state initialized directly from the fetched database record
  const [customName, setCustomName] = useState(certificate?.studentName || '');
  const [customCourse, setCustomCourse] = useState(certificate?.courseTitle || '');
  const [customDate, setCustomDate] = useState('');

  useEffect(() => {
    if (certificate) {
      setCustomName(certificate.studentName || '');
      setCustomCourse(certificate.courseTitle || '');
      if (certificate.issuedAt) {
        try {
          const d = new Date(certificate.issuedAt);
          setCustomDate(
            d.toLocaleDateString('en-US', {
              month: 'long',
              year: 'numeric',
            })
          );
        } catch {
          setCustomDate('November 2026');
        }
      }
    }
  }, [certificate]);

  if (!isOpen || !certificate) return null;

  const verifyUrl = `${window.location.origin}/verify/${certificate.certificateCode}`;

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(verifyUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // clipboard fallback
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-200">
      {/* Print Specific CSS to print only the exact 736x519 certificate */}
      <style>{`
        @media print {
          @page {
            size: landscape;
            margin: 0;
          }
          body {
            background: #fff !important;
            padding: 0 !important;
            margin: 0 !important;
          }
          body * {
            visibility: hidden !important;
          }
          #certificate-print-area, #certificate-print-area * {
            visibility: visible !important;
          }
          #certificate-print-area {
            position: fixed !important;
            left: 0 !important;
            top: 0 !important;
            width: 100vw !important;
            height: 100vh !important;
            margin: 0 !important;
            padding: 0 !important;
            border: none !important;
            box-shadow: none !important;
            display: flex !important;
            align-items: center !important;
            justify-content: center !important;
            background: #fff !important;
            z-index: 999999 !important;
          }
          .print\\:hidden, .controls {
            display: none !important;
          }
        }
      `}</style>

      {/* Modal Dialog Container */}
      <div className="bg-[#151922] border border-slate-800 rounded-3xl max-w-4xl w-full p-4 sm:p-6 text-slate-100 shadow-2xl relative my-auto">
        {/* Modal Header Controls (Hidden during print) */}
        <div className="print:hidden flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-800/80 mb-5">
          <div className="flex items-center space-x-2.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-xs uppercase tracking-wider text-emerald-400 font-bold font-mono">
                  Verified Academic Credential
                </span>
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
              </div>
              <p className="text-[11px] text-slate-400 font-mono">
                Code: <span className="text-slate-200 font-semibold">{certificate.certificateCode}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopyLink}
              className="text-xs px-3 py-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700/80 rounded-xl text-slate-200 transition-colors flex items-center gap-1.5 cursor-pointer"
              title="Copy verification link"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-slate-400" />}
              <span>{copied ? 'Link Copied!' : 'Copy Verification URL'}</span>
            </button>

            <button
              type="button"
              onClick={handlePrint}
              className="text-xs px-4 py-1.5 bg-[#0f3f8c] hover:bg-[#1a56b0] text-white font-semibold rounded-xl shadow-md transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print or save as PDF</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="text-slate-400 hover:text-white p-1.5 rounded-xl hover:bg-slate-800 transition-colors cursor-pointer"
              aria-label="Close modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Certificate Display Frame (Printable Area) */}
        <div id="certificate-print-area" className="w-full max-w-[920px] mx-auto overflow-hidden rounded-xl shadow-2xl border border-slate-800/80">
          <CertificateSvg
            studentName={customName || certificate.studentName}
            courseTitle={customCourse || certificate.courseTitle}
            issuedAt={certificate.issuedAt}
            certificateCode={certificate.certificateCode}
            instructorName={certificate.instructorName || 'Academic Director'}
            issuingOrganization={certificate.issuingOrganization || 'Vanguard Studio Academy'}
            verifyUrl={verifyUrl}
          />
        </div>

        {/* Interactive Data Controls / Dynamic Verification Form */}
        <div className="print:hidden mt-5 bg-[#1f2430] border border-slate-700/80 rounded-2xl p-4">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-slate-300 uppercase tracking-wider font-mono flex items-center gap-1.5">
              <Award className="w-3.5 h-3.5 text-amber-400" />
              <span>Database-Backed Certificate Details</span>
            </span>
            <Link
              to={getVerifyCertificatePath(certificate.certificateCode, auth?.user?.role, location.pathname)}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs text-emerald-400 hover:text-emerald-300 flex items-center gap-1 font-medium transition-colors"
            >
              <span>Public Verification Page</span>
              <ExternalLink className="w-3 h-3" />
            </Link>
          </div>

          <form className="grid grid-cols-1 sm:grid-cols-3 gap-3" onSubmit={(e) => e.preventDefault()}>
            <label className="flex flex-col gap-1.5 text-xs font-medium text-slate-300">
              <span>Full Name</span>
              <input
                id="nameInput"
                type="text"
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                placeholder="Student full name"
                className="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-[#2f6fc0]"
              />
            </label>

            <label className="flex flex-col gap-1.5 text-xs font-medium text-slate-300">
              <span>Course completed</span>
              <input
                id="courseInput"
                type="text"
                value={customCourse}
                onChange={(e) => setCustomCourse(e.target.value)}
                placeholder="Course title"
                className="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-[#2f6fc0]"
              />
            </label>

            <label className="flex flex-col gap-1.5 text-xs font-medium text-slate-300">
              <span>Month and year</span>
              <input
                id="dateInput"
                type="text"
                value={customDate}
                onChange={(e) => setCustomDate(e.target.value)}
                placeholder="Month 20XX"
                className="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-[#2f6fc0]"
              />
            </label>
          </form>

          <div className="mt-3.5 flex items-center justify-between text-[11px] text-slate-400 border-t border-slate-700/60 pt-3">
            <span>
              Issued to <strong className="text-slate-200">{certificate.studentName}</strong> for completing{' '}
              <strong className="text-slate-200">{certificate.courseTitle}</strong>.
            </span>
            <button
              type="button"
              onClick={handlePrint}
              className="bg-[#0f3f8c] hover:bg-[#1f6fd6] text-white font-semibold px-3 py-1 rounded-lg text-xs transition-colors cursor-pointer"
            >
              Print / Save PDF
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
