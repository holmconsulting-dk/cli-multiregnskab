import { ApiOperationError } from './types.js'
import type { ApiClient } from './types.js'

const VALID_LANGUAGES = ['DA', 'EN'] as const
const VALID_PAYMENT_TERMS = ['RUNNING_MONTH', 'NET', 'NET_CASH', 'ALREADY_PAID'] as const
const VALID_EINVOICE_TYPES = ['DK_GLN', 'DK_CVR', 'DK_PNUMMER', 'DK_SENUMMER', 'PEPPOL'] as const

export type CreateCustomerInput = {
  companyXid: number
  customerName: string
  currencyCode: string
  address1: string
  zipCode: string
  city: string
  countryCode: string
  languageCode: (typeof VALID_LANGUAGES)[number]
  customerNumber?: string
  privatePerson?: boolean
  companyIdentifier?: string
  address2?: string
  address3?: string
  phone?: string
  invoiceAtt?: string
  invoiceEmail?: string
  paymentTermsType?: (typeof VALID_PAYMENT_TERMS)[number]
  paymentTermsDays?: number
  electronicInvoice?: boolean
  electronicInvoiceDestinationType?: (typeof VALID_EINVOICE_TYPES)[number]
  electronicInvoiceAddress?: string
}

export const listCustomersOp = {
  execute: async (input: { companyXid: number; search?: string }, client: ApiClient) => {
    const { data, error, response } = await client.GET('/customers/{companyXid}', {
      params: { path: { companyXid: input.companyXid } },
    })
    if (error || !data) throw new ApiOperationError(JSON.stringify(error ?? 'Unknown error'), error, response)
    let customers = data.customers ?? []
    if (input.search) {
      const term = input.search.toLowerCase()
      customers = customers.filter(
        (c) => c.customerName.toLowerCase().includes(term) || (c.customerNumber ?? '').toLowerCase().includes(term)
      )
    }
    return { customers }
  },
}

export const createCustomerOp = {
  info: `Creates a new customer for a company.

Customer type:
  Default is a business customer. Set privatePerson: true for a private person.
  This affects how the customer appears on invoices.

Payment terms:
  paymentTermsType: RUNNING_MONTH | NET | NET_CASH | ALREADY_PAID
  paymentTermsDays: number of days for the payment term (e.g. 30) — independent of paymentTermsType

Electronic invoicing (all three required together when electronicInvoice is true):
  electronicInvoiceDestinationType: DK_GLN | DK_CVR | DK_PNUMMER | DK_SENUMMER | PEPPOL
  electronicInvoiceAddress: the destination address for the e-invoice

Example — private person:
{
  "companyXid": 123,
  "customerName": "Hans Andersen",
  "currencyCode": "DKK",
  "address1": "Markvejen 20",
  "zipCode": "8000",
  "city": "Aarhus",
  "countryCode": "DK",
  "languageCode": "DA",
  "paymentTermsType": "NET",
  "privatePerson": true
}

Example — business customer:
{
  "companyXid": 123,
  "customerName": "Acme ApS",
  "currencyCode": "DKK",
  "address1": "Industrivej 1",
  "zipCode": "2100",
  "city": "Copenhagen",
  "countryCode": "DK",
  "languageCode": "DA",
  "paymentTermsType": "NET",
  "companyIdentifier": "12345678"
}`,
  execute: async (input: CreateCustomerInput, client: ApiClient) => {
    if (input.electronicInvoice) {
      if (!input.electronicInvoiceDestinationType) throw new Error('electronicInvoiceDestinationType is required when electronicInvoice is true')
      if (!input.electronicInvoiceAddress) throw new Error('electronicInvoiceAddress is required when electronicInvoice is true')
    }
    const { data, error, response } = await client.POST('/customers', {
      body: {
        companyXid: input.companyXid,
        xid: 0,
        entityVersion: 0,
        customerName: input.customerName,
        currencyCode: input.currencyCode,
        address1: input.address1,
        zipCode: input.zipCode,
        city: input.city,
        countryCode: input.countryCode,
        languageCode: input.languageCode,
        ...(input.customerNumber && { customerNumber: input.customerNumber }),
        ...(input.privatePerson !== undefined && { privatePerson: input.privatePerson }),
        ...(input.companyIdentifier && { companyIdentifier: input.companyIdentifier }),
        ...(input.address2 && { address2: input.address2 }),
        ...(input.address3 && { address3: input.address3 }),
        ...(input.phone && { phone: input.phone }),
        ...(input.invoiceAtt && { invoiceAtt: input.invoiceAtt }),
        ...(input.invoiceEmail && { invoiceEmail: input.invoiceEmail }),
        ...(input.paymentTermsType && { paymentTermsType: input.paymentTermsType }),
        ...(input.paymentTermsDays !== undefined && { paymentTermsDays: input.paymentTermsDays }),
        ...(input.electronicInvoice !== undefined && { electronicInvoice: input.electronicInvoice }),
        ...(input.electronicInvoiceDestinationType && { electronicInvoiceDestinationType: input.electronicInvoiceDestinationType }),
        ...(input.electronicInvoiceAddress && { electronicInvoiceAddress: input.electronicInvoiceAddress }),
      },
    })
    if (error || !data) throw new ApiOperationError(JSON.stringify(error ?? 'Unknown error'), error, response)
    return { xid: data.xid }
  },
}

export type TestCustomerInput = {
  companyXid: number
  customerName: string
  languageCode?: (typeof VALID_LANGUAGES)[number]
  companyIdentifier?: string
  address1?: string
  address2?: string
  address3?: string
  zipCode?: string
  city?: string
  countryCode?: string
  currencyCode?: string
  electronicInvoice?: boolean
  electronicInvoiceDestinationType?: (typeof VALID_EINVOICE_TYPES)[number]
  electronicInvoiceAddress?: string
}

export const testCustomerOp = {
  info: `Submits partial customer data and returns the server's suggestions. Nothing is created.

Provide customerName plus whatever you know (e.g. companyIdentifier). Fields you leave out
are sent empty. The response contains the fields the server has suggestions for.

Reading the response:
  - A field with a value is a suggestion from the server.
  - A field that is null means the server has no suggestion for it.
  - In tests, the call returned null for ALL fields, also for a real CVR number, a wrong zip
    code and a misspelled name. No test has returned a suggestion. The meaning of null is not
    known.
  - An all-null response does NOT confirm that the CVR number or the address exists or is
    correct. Tell the user that the check gave no suggestions. Do not say that the data is
    verified.`,
  execute: async (input: TestCustomerInput, client: ApiClient) => {
    const { data, error, response } = await client.POST('/customers/test', {
      body: {
        companyXid: input.companyXid,
        xid: 0,
        entityVersion: 0,
        customerName: input.customerName,
        currencyCode: input.currencyCode ?? 'DKK',
        address1: input.address1 ?? '',
        zipCode: input.zipCode ?? '',
        city: input.city ?? '',
        countryCode: input.countryCode ?? 'DK',
        languageCode: input.languageCode ?? 'DA',
        ...(input.companyIdentifier && { companyIdentifier: input.companyIdentifier }),
        ...(input.address2 && { address2: input.address2 }),
        ...(input.address3 && { address3: input.address3 }),
        ...(input.electronicInvoice !== undefined && { electronicInvoice: input.electronicInvoice }),
        ...(input.electronicInvoiceDestinationType && { electronicInvoiceDestinationType: input.electronicInvoiceDestinationType }),
        ...(input.electronicInvoiceAddress && { electronicInvoiceAddress: input.electronicInvoiceAddress }),
      },
    })
    if (error || !data) throw new ApiOperationError(JSON.stringify(error ?? 'Unknown error'), error, response)
    return data
  },
}
