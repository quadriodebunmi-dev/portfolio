// Config-driven definitions for the admin content managers.
const statusOpts = (...vals) => vals.map((v) => ({ value: v, label: v[0].toUpperCase() + v.slice(1) }));

const productFields = (isCode) => [
  { name: 'title', label: 'Title', required: true },
  { name: 'slug', label: 'URL slug', help: 'Leave blank to generate from the title.' },
  { name: 'description', label: 'Description', type: 'textarea', rows: 8 },
  { name: 'coverImage', label: 'Cover image or video', type: 'image', video: true },
  { name: 'images', label: 'More images or videos (slideshow)', type: 'images', video: true, help: 'Optional. Shown after the cover as a slideshow.' },
  { name: 'price', label: 'Price (NGN)', type: 'price', required: true },
  { name: 'discountPrice', label: 'Discounted price (NGN)', type: 'price', help: 'Optional. Must be lower than the price.' },
  { name: 'fileStorageKey', label: isCode ? 'Source ZIP' : 'E-book file (PDF, EPUB or ZIP)', type: 'productFile', help: 'Stored privately. Buyers receive a time-limited link by email after payment.' },
  { name: 'category', label: 'Category' },
  ...(isCode
    ? [
        { name: 'technologies', label: 'Technologies', type: 'tags', help: 'Comma-separated.' },
        { name: 'features', label: 'Included features', type: 'lines', help: 'One per line. List only what is actually in the package.' },
        { name: 'version', label: 'Version' },
        { name: 'prerequisites', label: 'Prerequisites', type: 'textarea', rows: 3 },
        { name: 'demoUrl', label: 'Demo URL', type: 'url' },
      ]
    : [{ name: 'previewUrl', label: 'Sample / preview URL', type: 'url' }]),
  { name: 'licenseTerms', label: 'License / usage terms', type: 'textarea', rows: 5, help: isCode ? 'Shown before checkout; buyers must accept it.' : 'If set, buyers must accept it before checkout.' },
  { name: 'seoTitle', label: 'SEO title' },
  { name: 'seoDescription', label: 'SEO description', type: 'textarea', rows: 2 },
  { name: 'status', label: 'Status', type: 'select', options: statusOpts('draft', 'published', 'archived'), help: 'A file must be uploaded before publishing.' },
];

const productDefaults = { title: '', slug: '', description: '', coverImage: '', images: [], price: null, discountPrice: null, category: '', previewUrl: '', demoUrl: '', technologies: [], features: [], prerequisites: '', version: '', licenseTerms: '', seoTitle: '', seoDescription: '', fileStorageKey: '', fileName: '', fileSize: 0, status: 'draft' };

export const resources = {
  tools: {
    path: 'tools', title: 'Tools & technologies', singular: 'tool', reorder: true,
    columns: [{ key: 'logo', label: 'Logo', type: 'image' }, { key: 'name', label: 'Name' }, { key: 'isActive', label: 'Shown', type: 'bool' }],
    toggle: { key: 'isActive', on: true, off: false },
    defaults: { name: '', logo: '', website: '', isActive: true },
    fields: [
      { name: 'name', label: 'Name', required: true },
      { name: 'logo', label: 'Logo', type: 'image', video: true, help: 'Use a square or wide logo on a transparent background.' },
      { name: 'website', label: 'Website', type: 'url' },
      { name: 'isActive', label: 'Visible', type: 'checkbox', checkLabel: 'Show in the home page marquee' },
    ],
  },
  projects: {
    path: 'projects', title: 'Projects', singular: 'project', reorder: true,
    columns: [{ key: 'coverImage', label: '', type: 'image' }, { key: 'title', label: 'Title' }, { key: 'isFeatured', label: 'Featured', type: 'bool' }, { key: 'status', label: 'Status', type: 'status' }],
    toggle: { key: 'status', on: 'published', off: 'draft', label: ['Publish', 'Unpublish'] },
    defaults: { title: '', slug: '', description: '', details: '', coverImage: '', images: [], technologies: [], liveUrl: '', sourceUrl: '', category: '', completedAt: null, isFeatured: false, status: 'draft' },
    fields: [
      { name: 'title', label: 'Project name', required: true },
      { name: 'slug', label: 'URL slug', help: 'Leave blank to generate from the title.' },
      { name: 'description', label: 'Short description', type: 'textarea', rows: 3 },
      { name: 'details', label: 'Full description', type: 'textarea', rows: 8, help: 'Shown on the project page.' },
      { name: 'coverImage', label: 'Cover image or video', type: 'image', video: true },
      { name: 'images', label: 'More images or videos (slideshow)', type: 'images', video: true, help: 'Optional. Shown after the cover as a slideshow.' },
      { name: 'technologies', label: 'Technologies used', type: 'tags', help: 'Comma-separated.' },
      { name: 'liveUrl', label: 'Live demo URL', type: 'url' },
      { name: 'sourceUrl', label: 'Source code URL', type: 'url' },
      { name: 'category', label: 'Category' },
      { name: 'completedAt', label: 'Completion date', type: 'date' },
      { name: 'isFeatured', label: 'Featured', type: 'checkbox', checkLabel: 'Show on the home page' },
      { name: 'status', label: 'Status', type: 'select', options: statusOpts('draft', 'published') },
    ],
  },
  certificates: {
    path: 'certificates', title: 'Certificates', singular: 'certificate', reorder: true,
    columns: [{ key: 'image', label: '', type: 'image' }, { key: 'title', label: 'Title' }, { key: 'issuer', label: 'Issuer' }, { key: 'status', label: 'Status', type: 'status' }],
    toggle: { key: 'status', on: 'published', off: 'draft', label: ['Publish', 'Unpublish'] },
    defaults: { title: '', issuer: '', description: '', image: '', credentialId: '', credentialUrl: '', issueDate: null, expiryDate: null, skills: [], isFeatured: false, status: 'draft' },
    fields: [
      { name: 'title', label: 'Certificate name', required: true, placeholder: 'e.g. AWS Certified Cloud Practitioner' },
      { name: 'issuer', label: 'Issued by', placeholder: 'e.g. Amazon Web Services' },
      { name: 'image', label: 'Certificate image', type: 'image', help: 'A picture or scan of the certificate.' },
      { name: 'issueDate', label: 'Issue date', type: 'date' },
      { name: 'expiryDate', label: 'Expiry date', type: 'date', help: 'Leave blank if it does not expire.' },
      { name: 'credentialId', label: 'Credential ID' },
      { name: 'credentialUrl', label: 'Verification link', type: 'url', help: 'Where anyone can confirm the certificate is genuine.' },
      { name: 'description', label: 'Description', type: 'textarea', rows: 3, help: 'Optional. What the certificate covers.' },
      { name: 'skills', label: 'Skills covered', type: 'tags', help: 'Comma-separated.' },
      { name: 'isFeatured', label: 'Featured', type: 'checkbox', checkLabel: 'Show on the home page' },
      { name: 'status', label: 'Status', type: 'select', options: statusOpts('draft', 'published'), help: 'Only published certificates appear on the site.' },
    ],
  },
  testimonials: {
    path: 'testimonials', title: 'Testimonials', singular: 'testimonial', reorder: true,
    columns: [{ key: 'name', label: 'Name' }, { key: 'company', label: 'Company' }, { key: 'status', label: 'Status', type: 'status' }],
    toggle: { key: 'status', on: 'approved', off: 'pending', label: ['Approve', 'Unapprove'] },
    defaults: { name: '', role: '', company: '', content: '', avatar: '', date: null, isFeatured: false, status: 'pending' },
    fields: [
      { name: 'name', label: 'Person’s name', required: true },
      { name: 'role', label: 'Role' },
      { name: 'company', label: 'Company' },
      { name: 'content', label: 'Testimonial', type: 'textarea', required: true },
      { name: 'avatar', label: 'Profile image or video', type: 'image', video: true },
      { name: 'date', label: 'Date', type: 'date' },
      { name: 'isFeatured', label: 'Featured', type: 'checkbox', checkLabel: 'Mark as featured' },
      { name: 'status', label: 'Status', type: 'select', options: [{ value: 'pending', label: 'Pending (hidden)' }, { value: 'approved', label: 'Approved (public)' }], help: 'Only approved testimonials appear on the site.' },
    ],
  },
  ebooks: {
    path: 'ebooks', title: 'E-books', singular: 'e-book', reorder: true,
    columns: [{ key: 'coverImage', label: '', type: 'image' }, { key: 'title', label: 'Title' }, { key: 'price', label: 'Price', type: 'price' }, { key: 'status', label: 'Status', type: 'status' }],
    toggle: { key: 'status', on: 'published', off: 'draft', label: ['Publish', 'Unpublish'] },
    defaults: productDefaults,
    fields: productFields(false),
  },
  'source-codes': {
    path: 'source-codes', title: 'Source codes', singular: 'source-code package', reorder: true,
    columns: [{ key: 'coverImage', label: '', type: 'image' }, { key: 'title', label: 'Title' }, { key: 'price', label: 'Price', type: 'price' }, { key: 'status', label: 'Status', type: 'status' }],
    toggle: { key: 'status', on: 'published', off: 'draft', label: ['Publish', 'Unpublish'] },
    defaults: productDefaults,
    fields: productFields(true),
  },
};
