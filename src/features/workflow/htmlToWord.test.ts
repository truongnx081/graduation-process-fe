import { describe, expect, it } from 'vitest'
import { htmlToWordXml } from './htmlToWord'

describe('htmlToWordXml', () => {
  it('trả về một paragraph rỗng khi html rỗng', () => {
    expect(htmlToWordXml('')).toBe('<w:p><w:pPr><w:spacing w:before="0" w:after="100" w:line="300" w:lineRule="auto"/><w:jc w:val="both"/></w:pPr></w:p>')
  })

  it('chuyển đoạn văn bản thường thành paragraph với run text', () => {
    const xml = htmlToWordXml('<p>Xin chào</p>')
    expect(xml).toContain('<w:t xml:space="preserve">Xin chào</w:t>')
  })

  it('giữ định dạng in đậm, in nghiêng, gạch chân', () => {
    const xml = htmlToWordXml('<p><strong>Đậm</strong> <em>Nghiêng</em> <u>Gạch chân</u></p>')
    expect(xml).toContain('<w:b/><w:bCs/>')
    expect(xml).toContain('<w:i/><w:iCs/>')
    expect(xml).toContain('<w:u w:val="single"/>')
  })

  it('chuyển heading thành paragraph in đậm với cỡ chữ riêng', () => {
    const xml = htmlToWordXml('<h2>Tiêu đề</h2>')
    expect(xml).toContain('w:sz w:val="28"')
    expect(xml).toContain('<w:keepNext/>')
  })

  it('escape ký tự đặc biệt XML', () => {
    const xml = htmlToWordXml('<p>A &amp; B &lt;C&gt;</p>')
    expect(xml).toContain('A &amp; B &lt;C&gt;')
  })

  it('chuyển danh sách không thứ tự thành các đoạn có dấu •', () => {
    const xml = htmlToWordXml('<ul><li>Mục 1</li><li>Mục 2</li></ul>')
    expect(xml).toContain('•')
    expect(xml).toContain('Mục 1')
    expect(xml).toContain('Mục 2')
  })

  it('chuyển danh sách có thứ tự thành các đoạn đánh số', () => {
    const xml = htmlToWordXml('<ol><li>Một</li><li>Hai</li></ol>')
    expect(xml).toContain('1.')
    expect(xml).toContain('2.')
  })

  it('xử lý danh sách lồng nhau', () => {
    const xml = htmlToWordXml('<ul><li>Cha<ul><li>Con</li></ul></li></ul>')
    expect(xml).toContain('Cha')
    expect(xml).toContain('Con')
  })

  it('chuyển bảng thành w:tbl với đúng số cột và header', () => {
    const xml = htmlToWordXml('<table><tr><th>Cột 1</th><th>Cột 2</th></tr><tr><td>A</td><td>B</td></tr></table>')
    expect(xml).toContain('<w:tbl>')
    expect(xml).toContain('w:fill="F2F2F2"')
    expect(xml).toContain('A')
  })

  it('xử lý colspan trong bảng', () => {
    const xml = htmlToWordXml('<table><tr><td colspan="2">Gộp ô</td></tr></table>')
    expect(xml).toContain('<w:gridSpan w:val="2"/>')
  })

  it('bỏ qua bảng rỗng không có hàng', () => {
    const xml = htmlToWordXml('<table></table>')
    expect(xml).not.toContain('<w:tbl>')
  })

  it('chèn ngắt dòng cho thẻ br', () => {
    const xml = htmlToWordXml('<p>Dòng 1<br>Dòng 2</p>')
    expect(xml).toContain('<w:br/>')
  })

  it('bỏ qua thẻ hr', () => {
    const xml = htmlToWordXml('<p>Trước</p><hr/><p>Sau</p>')
    expect(xml).toContain('Trước')
    expect(xml).toContain('Sau')
  })
})
