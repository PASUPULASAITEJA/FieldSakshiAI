let connection
function db(){
 if(!connection)connection=new Promise((resolve,reject)=>{
 const req=indexedDB.open('field-sakshi-capture',1)
 req.onupgradeneeded=()=>req.result.createObjectStore('captures')
 req.onsuccess=()=>resolve(req.result)
 req.onerror=()=>reject(req.error)
 })
 return connection
}
export async function capture(key,value){
 const database=await db()
 return new Promise((resolve,reject)=>{
 const tx=database.transaction('captures',value===undefined?'readonly':'readwrite')
 const store=tx.objectStore('captures')
 const req=value===undefined?store.get(key):value===null?store.delete(key):store.put(value,key)
 tx.oncomplete=()=>resolve(req.result)
 tx.onabort=()=>reject(tx.error)
 })
}
export async function checkMedia(t){
 for(const item of t.attachments||[]){
 if(item.retired||!item.localKey)continue
 const data=await capture(item.localKey)
 if(!data?.size)return item
 }
 return null
}
export async function clearLocal(org){
 const database=await db()
 return new Promise((resolve,reject)=>{
 const tx=database.transaction('captures','readwrite'),request=tx.objectStore('captures').openCursor()
 request.onsuccess=()=>{const cursor=request.result;if(!cursor)return
 if(String(cursor.key).startsWith('org:'+org+':'))cursor.delete()
 cursor.continue()}
 tx.oncomplete=()=>resolve()
 tx.onabort=()=>reject(tx.error)
 })
}

