import QRCode from 'qrcode'

export default async function downloadQrImage({
  qrUrl,
  qrString,
}: {
  qrUrl?: string
  qrString?: string
}, fileName: string) {
  let source = qrUrl
  if (qrString) {
    try {
      source = await QRCode.toDataURL(qrString, { width: 640, margin: 2 })
    } catch {
      source = qrUrl
    }
  }
  if (!source) return

  let objectUrl = ''
  try {
    const response = await fetch(source)
    if (!response.ok) throw new Error('QR image could not be fetched')
    objectUrl = URL.createObjectURL(await response.blob())
    const link = document.createElement('a')
    link.href = objectUrl
    link.download = fileName
    document.body.append(link)
    link.click()
    link.remove()
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000)
  } catch {
    const fallbackLink = document.createElement('a')
    fallbackLink.href = qrUrl ?? source
    fallbackLink.download = fileName
    fallbackLink.target = '_blank'
    fallbackLink.rel = 'noopener noreferrer'
    fallbackLink.click()
  }
}