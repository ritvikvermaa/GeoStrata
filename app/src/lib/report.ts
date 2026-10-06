import type { Parcel, Unit } from '../types'
import type { MockParcel } from '../data/mockDb'
import { STRATUM_META } from './ulpin'
import type { FloorFlat } from './flats'

const UNIT_TYPE_LABEL: Record<Unit['type'], string> = {
  residential: 'Residential',
  commercial: 'Commercial',
  office: 'Office',
  amenity: 'Amenity',
  parking: 'Parking',
}

const ACCENT: [number, number, number] = [37, 99, 235]

function val(v: string | number | null | undefined): string {
  return v == null || v === '' ? '—' : String(v)
}

/**
 * Builds a paginated PDF report for a parcel and triggers a download: an
 * attribute block grouped by section, a per-floor flat table, and an occupancy
 * summary. jspdf is loaded on demand so it stays
 * out of the initial bundle.
 */
export async function downloadParcelReport(
  parcel: Parcel,
  meta: MockParcel | null,
  flats: FloorFlat[],
  filename: string,
) {
  const [{ jsPDF }, autoTableMod] = await Promise.all([
    import('jspdf'),
    import('jspdf-autotable'),
  ])
  const autoTable = autoTableMod.default

  const doc = new jsPDF({ unit: 'pt', format: 'a4' })
  const margin = 40
  const pageW = doc.internal.pageSize.getWidth()

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(16)
  doc.text('GeoStrata parcel report', margin, margin)

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(9)
  doc.setTextColor(120)
  doc.text(`Generated ${new Date().toLocaleString()}`, margin, margin + 16)

  doc.setTextColor(20)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(13)
  doc.text(doc.splitTextToSize(parcel.display_name, pageW - margin * 2), margin, margin + 40)

  const details: (string | number)[][] = [
    ['Identity', 'ULPIN', val(parcel.ulpin)],
    ['Identity', 'Name', val(parcel.display_name)],
    ['Identity', 'Address', val(meta?.address)],
    ['Identity', 'Locator code', val(parcel.locator_code)],
    ['Identity', 'Stratum', val(`${parcel.stratum} — ${STRATUM_META[parcel.stratum].label}`)],
    [
      'Identity',
      'Vertical extent',
      val(`${parcel.vertical_extent.z_min} m to ${parcel.vertical_extent.z_max} m vs. local ground`),
    ],
    ['Identity', 'Admin level', val(parcel.level)],
    ['Identity', 'Parent ULPIN', val(parcel.parent_ulpin)],
    ['Location', 'Latitude', val(parcel.centroid.lat)],
    ['Location', 'Longitude', val(parcel.centroid.lon)],
    ['Location', 'Tileset', val(parcel.tileset_id)],
    ['Location', 'Geometry ref', val(parcel.geometry_ref)],
    ['Ownership', 'Owner', val(parcel.owner.name)],
    ['Ownership', 'Owner ID', val(parcel.owner.id)],
    ['Ownership', 'Owner type', val(parcel.owner.type)],
    ['Ownership', 'Email', val(parcel.owner.contact?.email)],
    ['Ownership', 'Phone', val(parcel.owner.contact?.phone)],
    ['Rights & restrictions', 'Rights', val(parcel.rights.join('; '))],
    ['Rights & restrictions', 'Restrictions', val(parcel.restrictions.join('; '))],
  ]

  autoTable(doc, {
    startY: margin + 56,
    head: [['Section', 'Field', 'Value']],
    body: details,
    styles: { fontSize: 9, cellPadding: 4, overflow: 'linebreak' },
    headStyles: { fillColor: ACCENT },
    columnStyles: {
      0: { cellWidth: 120, fontStyle: 'bold' },
      1: { cellWidth: 110 },
    },
    theme: 'striped',
    margin: { left: margin, right: margin },
  })

  if (flats.length) {
    const sorted = [...flats].sort((a, b) => a.floor - b.floor || a.number - b.number)
    const occupied = flats.filter((f) => f.status === 'occupied').length
    const floors = new Set(flats.map((f) => f.floor)).size

    autoTable(doc, {
      startY: lastY(doc) + 24,
      head: [['Floor', 'Flat', 'Type', 'Area (m²)', 'Status', 'Owner / notes']],
      body: sorted.map((f) => [
        f.floor,
        f.label,
        UNIT_TYPE_LABEL[f.type],
        val(f.area_sqm),
        val(f.status),
        val(f.owner_name),
      ]),
      styles: { fontSize: 9, cellPadding: 4 },
      headStyles: { fillColor: ACCENT },
      theme: 'striped',
      margin: { left: margin, right: margin },
    })

    autoTable(doc, {
      startY: lastY(doc) + 24,
      head: [['Summary', '']],
      body: [
        ['Total flats', String(flats.length)],
        ['Occupied', String(occupied)],
        ['Vacant', String(flats.length - occupied)],
        ['Floors', String(floors)],
      ],
      styles: { fontSize: 9, cellPadding: 4 },
      headStyles: { fillColor: ACCENT },
      columnStyles: { 0: { cellWidth: 120, fontStyle: 'bold' } },
      theme: 'plain',
      margin: { left: margin, right: margin },
    })
  }

  const pages = doc.getNumberOfPages()
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(8)
    doc.setTextColor(150)
    doc.text(
      `${parcel.ulpin}   ·   page ${i} of ${pages}`,
      pageW - margin,
      doc.internal.pageSize.getHeight() - 20,
      { align: 'right' },
    )
  }

  doc.save(filename)
}

function lastY(doc: unknown): number {
  return (doc as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 0
}
