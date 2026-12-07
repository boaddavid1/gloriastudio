import React, { useState } from 'react';
import { Certificate } from '@elearning/shared';
import { CertificateSvg } from './CertificateSvg';
import { Printer, Copy, Check, X, ShieldCheck } from 'lucide-react';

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
            studentName={certificate.studentName}
            courseTitle={certificate.courseTitle}
            issuedAt={certificate.issuedAt}
            certificateCode={certificate.certificateCode}
            instructorName={certificate.instructorName || 'Academic Director'}
            issuingOrganization={certificate.issuingOrganization || 'Vanguard Studio Academy'}
            verifyUrl={verifyUrl}
          />
        </div>
      </div>
    </div>
  );
};
