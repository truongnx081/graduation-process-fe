import { describe, expect, it } from 'vitest'
import { parseStepConfig } from './stepConfigParse'

describe('parseStepConfig', () => {
  it('trả về null khi raw là null/undefined', () => {
    expect(parseStepConfig(null)).toBeNull()
    expect(parseStepConfig(undefined)).toBeNull()
  })

  it('parse JSON hợp lệ thành StepConfig', () => {
    expect(parseStepConfig('{"requireUpload":true}')).toEqual({ requireUpload: true })
  })

  it('trả về null khi JSON không hợp lệ', () => {
    expect(parseStepConfig('{invalid')).toBeNull()
  })
})
