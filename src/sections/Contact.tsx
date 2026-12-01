import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Check, Copy } from 'lucide-react';
import { contactInfo } from '../data/contact';
import { isPlaceholderId } from '../utils/format';

type EmailRowKey = 'personal' | 'greatlakes';

export function Contact() {
  const [copiedKey, setCopiedKey] = useState<EmailRowKey | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    document.documentElement.style.setProperty('--active-accent', '#ff6b2c');
  }, []);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const emailRows: ReadonlyArray<{
    key: EmailRowKey;
    label: string;
    address: string;
  }> = [
    {
      key: 'personal',
      label: 'Personal email',
      address: contactInfo.email,
    },
    {
      key: 'greatlakes',
      label: 'Great Lakes email',
      address: contactInfo.secondaryEmail,
    },
  ];

  const hasLinkedin = !contactInfo.linkedinUrl.includes('REPLACE_WITH_');
  const hasGithub = !contactInfo.githubUrl.includes('REPLACE_WITH_');

  const handleCopyEmail = async (key: EmailRowKey, address: string) => {
    if (isPlaceholderId(address)) return;
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
    }
    try {
      await navigator.clipboard.writeText(address);
      setCopiedKey(key);
      copyTimerRef.current = window.setTimeout(() => {
        setCopiedKey((current) => (current === key ? null : current));
        copyTimerRef.current = null;
      }, 2000);
    } catch {
      setCopiedKey(null);
    }
  };

  return (
    <section className="editorial-page" aria-label="Contact details">
      <div className="page-lead">
        <h1 className="page-title">Contact</h1>
        <p className="page-subtitle">
          Open to conversations around finance, analytics, and product roles.
        </p>
      </div>

      <ul className="contact-list">
        {emailRows.map(({ key, label, address }) => {
          const hasEmail = !isPlaceholderId(address);
          const isCopied = copiedKey === key;

          return (
            <li key={key} className="contact-row">
              <span className="contact-label">{label}</span>
              {hasEmail ? (
                <a
                  href={`mailto:${address}`}
                  className="contact-value contact-link"
                >
                  {address}
                </a>
              ) : (
                <span className="contact-value">{address}</span>
              )}
              <button
                type="button"
                className="copy-btn pressable"
                data-copied={isCopied}
                disabled={!hasEmail}
                aria-label={`Copy ${label.toLowerCase()}: ${address}`}
                onClick={() => handleCopyEmail(key, address)}
              >
                {isCopied ? (
                  <>
                    <Check size={16} strokeWidth={1.5} aria-hidden="true" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy size={16} strokeWidth={1.5} aria-hidden="true" />
                    <span>Copy email</span>
                  </>
                )}
              </button>
            </li>
          );
        })}

        <li className="contact-row">
          <span className="contact-label">LinkedIn</span>
          {hasLinkedin ? (
            <a
              href={contactInfo.linkedinUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="contact-value contact-link"
            >
              <span>{contactInfo.linkedinLabel}</span>
              <ArrowUpRight size={16} strokeWidth={1.5} aria-hidden="true" />
            </a>
          ) : (
            <span className="contact-value">{contactInfo.linkedinLabel}</span>
          )}
        </li>

        <li className="contact-row">
          <span className="contact-label">GitHub</span>
          {hasGithub ? (
            <a
              href={contactInfo.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="contact-value contact-link"
            >
              <span>{contactInfo.githubLabel}</span>
              <ArrowUpRight size={16} strokeWidth={1.5} aria-hidden="true" />
            </a>
          ) : (
            <span className="contact-value">{contactInfo.githubLabel}</span>
          )}
        </li>

        <li className="contact-row">
          <span className="contact-label">Location</span>
          <span className="contact-value">{contactInfo.location}</span>
        </li>
      </ul>
    </section>
  );
}
