import {expect,it} from 'vitest'
import {Group,InstancedMesh,Color,Matrix4,Vector3} from 'three'
import {fixtureBatches} from './fixtureBatches'

it('keeps neighbouring colours together and distant fixtures independently cullable',()=>{
 const scene=new Group(),fixtures=fixtureBatches()
 fixtures.add(-22,1,16,2,2,1,0x356744)
 fixtures.add(-23,2,16,1,1,2,0xfedcba)
 fixtures.add(186,1,-330,1,2,1,0x356744)
 fixtures.finish(scene)
 expect(scene.children).toHaveLength(2)
 const [pub,school]=scene.children as InstancedMesh[]
 expect(pub.count).toBe(2)
 expect(school.count).toBe(1)
 const tint=new Color(),m=new Matrix4()
 pub.getColorAt(1,tint)
 expect(tint.getHex()).toBe(0xfedcba)
 pub.getMatrixAt(1,m)
 expect(m.equals(new Matrix4().makeScale(1,1,2).setPosition(-23,2,16))).toBe(true)
 expect(pub.boundingSphere!.containsPoint(new Vector3(-23.5,2.5,17))).toBe(true)
 expect(pub.boundingSphere!.intersectsSphere(school.boundingSphere!)).toBe(false)
})
