import { TempleSettings } from '../models/index.js'
import { mutate } from '../services/ledger.js'
import { fail, image, money, str } from '../utils/input.js'
const view = ({ name, upi, qr, cash, gpay }) => ({ name, upi, qr, cash, gpay })
export async function get(req, res) { res.json(view(await TempleSettings.findById('temple'))) }
export async function put(req, res) {
  const name = str(req.body.name)
  const upi = str(req.body.upi ?? '')
  if (!name || (upi && !/^[\w.-]+@[\w.-]+$/.test(upi))) fail('INVALID_SETTINGS')
  const update = { name, upi, cash: money(req.body.cash), gpay: money(req.body.gpay) }
  if (req.body.qr !== undefined) update.qr = image(req.body.qr)
  const settings = await mutate(async (session, document) => {
    document.set(update)
    return document.save({ session })
  })
  res.json(view(settings))
}
