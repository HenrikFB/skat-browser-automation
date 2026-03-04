import { LocalFileCustomerRepository } from "./local-file/CustomerRepository"
import { LocalFileJobRepository } from "./local-file/JobRepository"
import { LocalFileResultRepository } from "./local-file/ResultRepository"

export const customerRepository = new LocalFileCustomerRepository()
export const jobRepository = new LocalFileJobRepository()
export const resultRepository = new LocalFileResultRepository()
