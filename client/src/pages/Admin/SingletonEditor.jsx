import { useEffect, useState } from 'react';
import { api } from '../../services/api.js';
import { setIn } from '../../utils/format.js';
import FormFields from '../../components/admin/FormFields.jsx';
import FileUploader from '../../components/admin/FileUploader.jsx';
import { LoadingState, ErrorState } from '../../components/States.jsx';

/** Edits the profile or site-settings singleton. Only `fields` are shown, but the whole object is saved. */
export default function SingletonEditor({ title, endpoint, rootKey, fields, resume = false, intro }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [errors, setErrors] = useState({});
  const [msg, setMsg] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setData(null);
    api.get(endpoint).then((r) => setData(r[rootKey])).catch(setError);
  }, [endpoint, rootKey]);

  if (error) return <ErrorState error={error} />;
  if (!data) return <LoadingState />;

  async function save(e) {
    e.preventDefault();
    setSaving(true);
    setErrors({});
    setMsg(null);
    try {
      await api.put(endpoint, data);
      setMsg({ ok: true, text: 'Changes saved.' });
    } catch (err) {
      setErrors(err.fields || {});
      setMsg({ ok: false, text: err.message });
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={save} noValidate className="max-w-3xl">
      <h2 className="mb-2 text-3xl">{title}</h2>
      {intro && <p className="mb-6 text-muted">{intro}</p>}
      <FormFields fields={fields} form={data} errors={errors} setField={(n, v) => setData((d) => setIn(d, n, v))} setMany={(p) => setData((d) => ({ ...d, ...p }))} />
      {resume && (
        <div className="field">
          <span className="label">Résumé (PDF)</span>
          <FileUploader endpoint="/admin/uploads/resume" accept=".pdf" label="Résumé" current={data.resumeFile}
            onUploaded={(r) => setData((d) => ({ ...d, resumeFile: r.resumeFile }))}
            onRemove={async () => { await api.del('/admin/profile/resume'); setData((d) => ({ ...d, resumeFile: null })); }} />
          <span className="help block">Visitors can download it only when “Show résumé download” is on in Hire me settings.</span>
        </div>
      )}
      {msg && <p className={`alert mb-4 ${msg.ok ? 'alert-ok' : 'alert-error'}`} role="status">{msg.text}</p>}
      <button className="btn btn-primary" disabled={saving}>{saving ? 'Saving…' : 'Save changes'}</button>
    </form>
  );
}

export const profileFields = [
  { name: 'name', label: 'Name', required: true },
  { name: 'title', label: 'Professional title' },
  { name: 'shortBio', label: 'Short bio', type: 'textarea', rows: 3, help: 'Shown in the home page hero.' },
  { name: 'bio', label: 'Full bio', type: 'textarea', rows: 8 },
  { name: 'profileImage', label: 'Profile image or video', type: 'image', video: true },
  { name: 'contactEmail', label: 'Public contact email', type: 'email' },
  { name: 'stats.projects', label: 'Projects number (home page)', type: 'number', help: 'Leave blank to count published projects automatically.' },
  { name: 'stats.clients', label: 'Happy clients number (home page)', type: 'number', help: 'Leave blank to count approved testimonial authors automatically.' },
  { name: 'stats.reviews', label: 'Reviews number (home page)', type: 'number', help: 'Leave blank to count approved testimonials automatically.' },
  { name: 'socialLinks', label: 'Social links', type: 'repeater', addLabel: 'Add link', fields: [{ name: 'label', label: 'Label (e.g. GitHub)' }, { name: 'url', label: 'URL', placeholder: 'https://' }] },
];

const colOptions = (max) => Array.from({ length: max }, (_, i) => ({ value: i + 1, label: `${i + 1} column${i ? 's' : ''}` }));
// Three selects (phone / tablet / desktop) for one card grid.
const gridFields = (key, label, help) => [
  { name: `layout.${key}.mobile`, label: `${label}: phones`, type: 'select', options: colOptions(2), help },
  { name: `layout.${key}.tablet`, label: `${label}: tablets`, type: 'select', options: colOptions(3) },
  { name: `layout.${key}.desktop`, label: `${label}: desktops`, type: 'select', options: colOptions(4) },
];

export const settingsSections = {
  layout: {
    title: 'Card layout',
    fields: [
      ...gridFields('projects', 'Projects', 'How many cards sit side by side. Phones are under 768px wide, tablets 768px and up, desktops 1024px and up. Applies to the Projects page and the home page.'),
      ...gridFields('ebooks', 'E-books'),
      ...gridFields('sourceCodes', 'Source codes'),
      ...gridFields('certificates', 'Certificates'),
      ...gridFields('testimonials', 'Testimonials'),
    ],
  },
  support: {
    title: 'Support settings',
    fields: [
      { name: 'support.enabled', label: 'Enabled', type: 'checkbox', checkLabel: 'Accept support payments' },
      { name: 'support.message', label: 'Message', type: 'textarea', rows: 5 },
      { name: 'support.suggestedAmounts', label: 'Suggested amounts (NGN)', type: 'priceList' },
      { name: 'support.allowCustom', label: 'Custom amount', type: 'checkbox', checkLabel: 'Let supporters enter their own amount' },
      { name: 'support.minAmount', label: 'Minimum custom amount (NGN)', type: 'price' },
      { name: 'support.maxAmount', label: 'Maximum custom amount (NGN)', type: 'price' },
    ],
  },
  'hire-me': {
    title: 'Hire me page',
    fields: [
      { name: 'hireMe.statement', label: 'Statement', type: 'textarea', rows: 4 },
      { name: 'hireMe.availability', label: 'Availability', type: 'select', options: [{ value: 'available', label: 'Available' }, { value: 'limited', label: 'Limited' }, { value: 'unavailable', label: 'Unavailable' }] },
      { name: 'hireMe.availabilityNote', label: 'Availability note' },
      { name: 'hireMe.services', label: 'Services', type: 'repeater', addLabel: 'Add service', fields: [{ name: 'title', label: 'Title' }, { name: 'description', label: 'Description', type: 'textarea' }] },
      { name: 'hireMe.process', label: 'Process steps', type: 'repeater', addLabel: 'Add step', fields: [{ name: 'title', label: 'Title' }, { name: 'description', label: 'Description', type: 'textarea' }] },
      { name: 'hireMe.resumeVisible', label: 'Résumé', type: 'checkbox', checkLabel: 'Show résumé download' },
    ],
  },
  contact: {
    title: 'Contact page',
    fields: [
      { name: 'contact.pageText', label: 'Intro text', type: 'textarea', rows: 3 },
      { name: 'contact.phone', label: 'Phone' },
      { name: 'contact.location', label: 'Location' },
    ],
  },
  site: {
    title: 'Site settings',
    fields: [
      { name: 'site.title', label: 'Site title', required: true },
      { name: 'site.description', label: 'Meta description', type: 'textarea', rows: 2 },
      { name: 'site.keywords', label: 'Keywords' },
      { name: 'site.logo', label: 'Logo', type: 'image' },
      { name: 'site.favicon', label: 'Favicon', type: 'image' },
      { name: 'site.ogImage', label: 'Social share image', type: 'image' },
      { name: 'site.navLinks', label: 'Navigation links', type: 'repeater', addLabel: 'Add link', fields: [{ name: 'label', label: 'Label' }, { name: 'path', label: 'Path', placeholder: '/projects' }] },
      { name: 'site.footerLinks', label: 'Extra footer links', type: 'repeater', addLabel: 'Add link', fields: [{ name: 'label', label: 'Label' }, { name: 'url', label: 'URL or path' }] },
      { name: 'site.banner.enabled', label: 'Banner', type: 'checkbox', checkLabel: 'Show an announcement banner' },
      { name: 'site.banner.text', label: 'Banner text' },
      { name: 'site.banner.link', label: 'Banner link', type: 'url' },
    ],
  },
};
