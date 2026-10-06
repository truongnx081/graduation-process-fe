import { Card as AntCard } from 'antd'
import { CardRoot } from './Card'
export { CardHeader, CardBody, CardFooter } from './Card'
export type { CardProps } from './Card'
export const Card = Object.assign(CardRoot, { Meta: AntCard.Meta, Grid: AntCard.Grid })
