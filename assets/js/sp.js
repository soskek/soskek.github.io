// https://github.com/antimatter15/splat/tree/main
// https://rmurai.co.uk/projects/GaussianSplattingSLAM/main.js
let cameras = [
    {
        id: 0,
        img_name: "00001",
        width: 1959,
        height: 1090,
        position: [
            /* -3.0089893469241797, -0.11086489695181866, -3.7527640949141428,*/
	     0, 0, 3,
        ],
        rotation: [
            [0.876134201218856, 0.06925962026449776, 0.47706599800804744],
            [-0.04747421839895102, 0.9972110940209488, -0.057586739349882114],
            [-0.4797239414934443, 0.027805376500959853, 0.8769787916452908],
        ],
        fy: 1164.6601287484507,
        fx: 1159.5880733038064,
    },
];
let camera = cameras[0];

function getProjectionMatrix(fx, fy, width, height) {
    const znear = 0.2;
    const zfar = 200;
    return [
        [(2 * fx) / width, 0, 0, 0],
        [0, -(2 * fy) / height, 0, 0],
        [0, 0, zfar / (zfar - znear), 1],
        [0, 0, -(zfar * znear) / (zfar - znear), 0],
    ].flat();
}

function getViewMatrix(camera) {
    const R = camera.rotation.flat();
    const t = camera.position;
    const camToWorld = [
        [R[0], R[1], R[2], 0],
        [R[3], R[4], R[5], 0],
        [R[6], R[7], R[8], 0],
        [
            -t[0] * R[0] - t[1] * R[3] - t[2] * R[6],
            -t[0] * R[1] - t[1] * R[4] - t[2] * R[7],
            -t[0] * R[2] - t[1] * R[5] - t[2] * R[8],
            1,
        ],
    ].flat();
    return camToWorld;
}

function multiply4(a, b) {
    return [
        b[0] * a[0] + b[1] * a[4] + b[2] * a[8] + b[3] * a[12],
        b[0] * a[1] + b[1] * a[5] + b[2] * a[9] + b[3] * a[13],
        b[0] * a[2] + b[1] * a[6] + b[2] * a[10] + b[3] * a[14],
        b[0] * a[3] + b[1] * a[7] + b[2] * a[11] + b[3] * a[15],
        b[4] * a[0] + b[5] * a[4] + b[6] * a[8] + b[7] * a[12],
        b[4] * a[1] + b[5] * a[5] + b[6] * a[9] + b[7] * a[13],
        b[4] * a[2] + b[5] * a[6] + b[6] * a[10] + b[7] * a[14],
        b[4] * a[3] + b[5] * a[7] + b[6] * a[11] + b[7] * a[15],
        b[8] * a[0] + b[9] * a[4] + b[10] * a[8] + b[11] * a[12],
        b[8] * a[1] + b[9] * a[5] + b[10] * a[9] + b[11] * a[13],
        b[8] * a[2] + b[9] * a[6] + b[10] * a[10] + b[11] * a[14],
        b[8] * a[3] + b[9] * a[7] + b[10] * a[11] + b[11] * a[15],
        b[12] * a[0] + b[13] * a[4] + b[14] * a[8] + b[15] * a[12],
        b[12] * a[1] + b[13] * a[5] + b[14] * a[9] + b[15] * a[13],
        b[12] * a[2] + b[13] * a[6] + b[14] * a[10] + b[15] * a[14],
        b[12] * a[3] + b[13] * a[7] + b[14] * a[11] + b[15] * a[15],
    ];
}

function invert4(a) {
    let b00 = a[0] * a[5] - a[1] * a[4];
    let b01 = a[0] * a[6] - a[2] * a[4];
    let b02 = a[0] * a[7] - a[3] * a[4];
    let b03 = a[1] * a[6] - a[2] * a[5];
    let b04 = a[1] * a[7] - a[3] * a[5];
    let b05 = a[2] * a[7] - a[3] * a[6];
    let b06 = a[8] * a[13] - a[9] * a[12];
    let b07 = a[8] * a[14] - a[10] * a[12];
    let b08 = a[8] * a[15] - a[11] * a[12];
    let b09 = a[9] * a[14] - a[10] * a[13];
    let b10 = a[9] * a[15] - a[11] * a[13];
    let b11 = a[10] * a[15] - a[11] * a[14];
    let det =
        b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06;
    if (!det) return null;
    return [
        (a[5] * b11 - a[6] * b10 + a[7] * b09) / det,
        (a[2] * b10 - a[1] * b11 - a[3] * b09) / det,
        (a[13] * b05 - a[14] * b04 + a[15] * b03) / det,
        (a[10] * b04 - a[9] * b05 - a[11] * b03) / det,
        (a[6] * b08 - a[4] * b11 - a[7] * b07) / det,
        (a[0] * b11 - a[2] * b08 + a[3] * b07) / det,
        (a[14] * b02 - a[12] * b05 - a[15] * b01) / det,
        (a[8] * b05 - a[10] * b02 + a[11] * b01) / det,
        (a[4] * b10 - a[5] * b08 + a[7] * b06) / det,
        (a[1] * b08 - a[0] * b10 - a[3] * b06) / det,
        (a[12] * b04 - a[13] * b02 + a[15] * b00) / det,
        (a[9] * b02 - a[8] * b04 - a[11] * b00) / det,
        (a[5] * b07 - a[4] * b09 - a[6] * b06) / det,
        (a[0] * b09 - a[1] * b07 + a[2] * b06) / det,
        (a[13] * b01 - a[12] * b03 - a[14] * b00) / det,
        (a[8] * b03 - a[9] * b01 + a[10] * b00) / det,
    ];
}

function rotate4(a, rad, x, y, z) {
    let len = Math.hypot(x, y, z);
    x /= len;
    y /= len;
    z /= len;
    let s = Math.sin(rad);
    let c = Math.cos(rad);
    let t = 1 - c;
    let b00 = x * x * t + c;
    let b01 = y * x * t + z * s;
    let b02 = z * x * t - y * s;
    let b10 = x * y * t - z * s;
    let b11 = y * y * t + c;
    let b12 = z * y * t + x * s;
    let b20 = x * z * t + y * s;
    let b21 = y * z * t - x * s;
    let b22 = z * z * t + c;
    return [
        a[0] * b00 + a[4] * b01 + a[8] * b02,
        a[1] * b00 + a[5] * b01 + a[9] * b02,
        a[2] * b00 + a[6] * b01 + a[10] * b02,
        a[3] * b00 + a[7] * b01 + a[11] * b02,
        a[0] * b10 + a[4] * b11 + a[8] * b12,
        a[1] * b10 + a[5] * b11 + a[9] * b12,
        a[2] * b10 + a[6] * b11 + a[10] * b12,
        a[3] * b10 + a[7] * b11 + a[11] * b12,
        a[0] * b20 + a[4] * b21 + a[8] * b22,
        a[1] * b20 + a[5] * b21 + a[9] * b22,
        a[2] * b20 + a[6] * b21 + a[10] * b22,
        a[3] * b20 + a[7] * b21 + a[11] * b22,
        ...a.slice(12, 16),
    ];
}

function translate4(a, x, y, z) {
    return [
        ...a.slice(0, 12),
        a[0] * x + a[4] * y + a[8] * z + a[12],
        a[1] * x + a[5] * y + a[9] * z + a[13],
        a[2] * x + a[6] * y + a[10] * z + a[14],
        a[3] * x + a[7] * y + a[11] * z + a[15],
    ];
}

function createWorker(self) {
    let buffer;
    let vertexCount = 0;
    let viewProj, patrol, lastPatrol;
    // Conservative union of the vertex shader's clip tests across the entire
    // orbit. The small header sees only a fraction of the scene. Keep all the
    // indices for free camera movement, with an extra compact list for idle use.
    function patrolIndices(data, sorted, { halfX, halfY, yaw, pitch, pivot }) {
        const indices = new Uint32Array(sorted.length);
        let n = 0;
        for (const i of sorted) {
            const x = Math.abs(data[i * 8]);
            const y = data[i * 8 + 1], z = data[i * 8 + 2];
            const v = Math.abs(.866025404 * y - .5 * z);
            const depth = 5.4 + .5 * y + .866025404 * z;
            const d = Math.abs(depth - pivot);
            // Bound each coordinate using |sin(a)| <= |a| and 1-cos(a) <= a²/2.
            const dx = yaw * (d + yaw * x / 2);
            const dz = yaw * (x + yaw * d / 2);
            const dy = pitch * (d + dz + pitch * v / 2);
            const far = depth + dz + pitch * (v + pitch * (d + dz) / 2);
            if (x <= dx + halfX * far && v <= dy + halfY * far) indices[n++] = i;
        }
        return indices.subarray(0, n);
    }
    // 6*4 + 4 + 4 = 8*4
    // XYZ - Position (Float32)
    // XYZ - Scale (Float32)
    // RGBA - colors (uint8)
    // IJKL - quaternion/rot (uint8)
    const rowLength = 3 * 4 + 3 * 4 + 4 + 4;
    let lastProj = [];
    let depthIndex = new Uint32Array();
    let lastVertexCount = 0;

    var _floatView = new Float32Array(1);
    var _int32View = new Int32Array(_floatView.buffer);

    function floatToHalf(float) {
        _floatView[0] = float;
        var f = _int32View[0];

        var sign = (f >> 31) & 0x0001;
        var exp = (f >> 23) & 0x00ff;
        var frac = f & 0x007fffff;

        var newExp;
        if (exp == 0) {
            newExp = 0;
        } else if (exp < 113) {
            newExp = 0;
            frac |= 0x00800000;
            frac = frac >> (113 - exp);
            if (frac & 0x01000000) {
                newExp = 1;
                frac = 0;
            }
        } else if (exp < 142) {
            newExp = exp - 112;
        } else {
            newExp = 31;
            frac = 0;
        }

        return (sign << 15) | (newExp << 10) | (frac >> 13);
    }

    function packHalf2x16(x, y) {
        return (floatToHalf(x) | (floatToHalf(y) << 16)) >>> 0;
    }

    const config={"count": 892743, "unit": 16384.0, "cb": 7, "sc": 16.0, "lo": -409999, "hi": 410001};
    const radii=Float32Array.from({length:256},(_,i)=>2**(i/config.sc-14));
    // The input has 50,000 equal-radius background samples on a Fibonacci sphere.
    const dome=new Float32Array(50000*3);
    for(let i=0;i<50000;i++){
        const a=Math.fround(i*Math.fround(2.39996315)),z=1-(i+.5)/25000;
        const r=Math.sqrt(1-z*z)*100;
        dome[3*i]=r*Math.cos(a);dome[3*i+1]=r*Math.sin(a);dome[3*i+2]=100*z;
    }
    let merged=0, packed=false;
    function append(parts){
        const total=merged + parts.reduce((a,p)=>a+(p.byteLength-1)/20,0);
        if(total>config.count || parts.some(p=>(p.byteLength-1)%20))throw Error("Bad ginkgo layer");
        const raw=new Uint8Array(total*32),floats=new Float32Array(raw.buffer);
        if(merged)raw.set(new Uint8Array(buffer));
        let k=merged;

        for(const part of parts){
            const b=new Uint8Array(part,1),n=b.length/20,xyz=[0,0,0];
            const rgb=255/((1<<new Uint8Array(part)[0])-1);
            let skyIndex=0;
            for(let i=0;i<n;i++,k++){
                if(b[i+n*15]===255){
                    skyIndex+=b[i]+256*b[i+n];
                    for(let j=0;j<3;j++){
                        floats[8*k+j]=dome[3*skyIndex+j];
                        floats[8*k+j+3]=1.7+b[i+9*n]/800;
                        raw[32*k+29+j]=128;
                    }
                    raw[32*k+28]=255;
                }else{
                for(let j=0;j<3;j++){
                    const u=i+j*n;
                    const d=b[u]+256*b[u+n*3]+65536*b[u+n*6];
                    xyz[j]+=(d>>>1)^-(d&1);
                    floats[8*k+j]=4*Math.sinh(xyz[j]/config.unit);
                    floats[8*k+j+3]=radii[b[u+n*9]];
                }
                const tag=b[i+n*15],major=(tag/5)|0;
                let sq=0;
                for(let t=1;t<4;t++){
                    const val=b[i+(11+t)*n];
                    raw[32*k+28+((major+t)&3)]=val;
                    sq+=(val-128)*(val-128);
                }
                const max=Math.round(Math.sqrt(16384-sq))+tag%5-2;
                raw[32*k+28+major]=max+128;
                if(max===128)for(let t=1;t<4;t++){
                    const p=32*k+28+((major+t)&3);raw[p]=256-raw[p];
                }
                }
                const g=b[i+n*16];
                raw[32*k+24]=Math.round((g+b[i+n*17]-128)*rgb);
                raw[32*k+25]=Math.round(g*rgb);
                raw[32*k+26]=Math.round((g+b[i+n*18]-128)*rgb);
                raw[32*k+27]=Math.round(b[i+n*19]*255/63);
            }
        }
        // Restore approximate volume x alpha order to break ties in the 16-bit depth sort.
        const bins=new Uint32Array(32768),keys=new Uint16Array(total);
        const dst=new Uint32Array(total*8),src=new Uint32Array(raw.buffer),seeds=[];
        for(let i=0;i<total;i++){
            const j=i*8;
            const importance=floats[j+3]*floats[j+4]*floats[j+5]*raw[32*i+27];
            const key=Math.min(32767,Math.max(0,8192-Math.log2(importance)*512))|0;
            keys[i]=key;
            bins[key]++;
            if(i%41===0){
                const p=32*i+24,r=raw[p],g=raw[p+1],b=raw[p+2];
                if(r>=177&&g>=112&&r-g>=14&&g-b>=48&&raw[p+3]>=108)
                    seeds.push({x:floats[j],y:floats[j+1],z:floats[j+2],rgb:[r,g,b]});
            }
        }
        let offset=0;
        for(let i=0;i<bins.length;i++){const n=bins[i];bins[i]=offset;offset+=n}
        for(let i=0;i<total;i++){
            const ptr=bins[keys[i]]++*8;
            for(let j=0;j<8;j++)dst[ptr+j]=src[8*i+j];
        }
        buffer=dst.buffer;vertexCount=merged=total;packed=true;lastVertexCount=-1;
        self.postMessage({seeds});
    }

    function generateTexture() {
        if (!buffer) return;
        const f_buffer = new Float32Array(buffer);
        const u_buffer = new Uint8Array(buffer);

        var texwidth = 1024 * 2; // Set to your desired width
        var texheight = Math.ceil((2 * vertexCount) / texwidth); // Set to your desired height
        var texdata = new Uint32Array(texwidth * texheight * 4); // 4 components per pixel (RGBA)
        var texdata_c = new Uint8Array(texdata.buffer);
        var texdata_f = new Float32Array(texdata.buffer);

        // Here we convert from a .splat file buffer into a texture
        // With a little bit more foresight perhaps this texture file
        // should have been the native format as it'd be very easy to
        // load it into webgl.
        for (let i = 0; i < vertexCount; i++) {
            // x, y, z
            texdata_f[8 * i + 0] = f_buffer[8 * i + 0];
            texdata_f[8 * i + 1] = f_buffer[8 * i + 1];
            texdata_f[8 * i + 2] = f_buffer[8 * i + 2];

            // r, g, b, a
            texdata_c[4 * (8 * i + 7) + 0] = u_buffer[32 * i + 24 + 0];
            texdata_c[4 * (8 * i + 7) + 1] = u_buffer[32 * i + 24 + 1];
            texdata_c[4 * (8 * i + 7) + 2] = u_buffer[32 * i + 24 + 2];
            texdata_c[4 * (8 * i + 7) + 3] = u_buffer[32 * i + 24 + 3];

            // quaternions
            let scale = [
                f_buffer[8 * i + 3 + 0],
                f_buffer[8 * i + 3 + 1],
                f_buffer[8 * i + 3 + 2],
            ];
            let rot = [
                (u_buffer[32 * i + 28 + 0] - 128) / 128,
                (u_buffer[32 * i + 28 + 1] - 128) / 128,
                (u_buffer[32 * i + 28 + 2] - 128) / 128,
                (u_buffer[32 * i + 28 + 3] - 128) / 128,
            ];

            // Compute the matrix product of S and R (M = S * R)
            const M = [
                1.0 - 2.0 * (rot[2] * rot[2] + rot[3] * rot[3]),
                2.0 * (rot[1] * rot[2] + rot[0] * rot[3]),
                2.0 * (rot[1] * rot[3] - rot[0] * rot[2]),

                2.0 * (rot[1] * rot[2] - rot[0] * rot[3]),
                1.0 - 2.0 * (rot[1] * rot[1] + rot[3] * rot[3]),
                2.0 * (rot[2] * rot[3] + rot[0] * rot[1]),

                2.0 * (rot[1] * rot[3] + rot[0] * rot[2]),
                2.0 * (rot[2] * rot[3] - rot[0] * rot[1]),
                1.0 - 2.0 * (rot[1] * rot[1] + rot[2] * rot[2]),
            ].map((k, i) => k * scale[Math.floor(i / 3)]);

            const sigma = [
                M[0] * M[0] + M[3] * M[3] + M[6] * M[6],
                M[0] * M[1] + M[3] * M[4] + M[6] * M[7],
                M[0] * M[2] + M[3] * M[5] + M[6] * M[8],
                M[1] * M[1] + M[4] * M[4] + M[7] * M[7],
                M[1] * M[2] + M[4] * M[5] + M[7] * M[8],
                M[2] * M[2] + M[5] * M[5] + M[8] * M[8],
            ];

            texdata[8 * i + 4] = packHalf2x16(4 * sigma[0], 4 * sigma[1]);
            texdata[8 * i + 5] = packHalf2x16(4 * sigma[2], 4 * sigma[3]);
            texdata[8 * i + 6] = packHalf2x16(4 * sigma[4], 4 * sigma[5]);
        }

        self.postMessage({ texdata, texwidth, texheight }, [texdata.buffer]);
    }

    function runSort(viewProj) {
        if (!buffer) return;
        const f_buffer = new Float32Array(buffer);
        if (lastVertexCount == vertexCount) {
            let dot =
                lastProj[2] * viewProj[2] +
                lastProj[6] * viewProj[6] +
                lastProj[10] * viewProj[10];
            if (Math.abs(dot - 1) < 0.01 && patrol?.halfX === lastPatrol?.halfX &&
                patrol?.halfY === lastPatrol?.halfY) {
                return;
            }
        } else {
            generateTexture();
            lastVertexCount = vertexCount;
        }

        let maxDepth = -Infinity;
        let minDepth = Infinity;
        let sizeList = new Int32Array(vertexCount);
        for (let i = 0; i < vertexCount; i++) {
            let depth =
                ((viewProj[2] * f_buffer[8 * i + 0] +
                    viewProj[6] * f_buffer[8 * i + 1] +
                    viewProj[10] * f_buffer[8 * i + 2]) *
                    4096) |
                0;
            sizeList[i] = depth;
            if (depth > maxDepth) maxDepth = depth;
            if (depth < minDepth) minDepth = depth;
        }

        // This is a 16 bit single-pass counting sort
        if(packed && patrol){minDepth=config.lo;maxDepth=config.hi;}
        else if(packed){
            minDepth=Infinity;maxDepth=-Infinity;
            for(let t=0;t<dome.length;t+=3){
                const d=((viewProj[2]*dome[t]+viewProj[6]*dome[t+1]+viewProj[10]*dome[t+2])*4096)|0;
                if(d<minDepth)minDepth=d;if(d>maxDepth)maxDepth=d;
            }
        }
        let depthInv = 65535 / Math.max(1, maxDepth - minDepth);
        let counts0 = new Uint32Array(256 * 256);
        for (let i = 0; i < vertexCount; i++) {
            sizeList[i] = Math.max(0,Math.min(65535,((sizeList[i] - minDepth) * depthInv) | 0));
            counts0[sizeList[i]]++;
        }
        let starts0 = new Uint32Array(256 * 256);
        for (let i = 1; i < 256 * 256; i++)
            starts0[i] = starts0[i - 1] + counts0[i - 1];
        depthIndex = new Uint32Array(vertexCount);
        for (let i = 0; i < vertexCount; i++)
            depthIndex[starts0[sizeList[i]]++] = i;


        lastProj = viewProj;
        lastPatrol = patrol;
        const compact = patrol && patrolIndices(f_buffer, depthIndex, patrol);
        const transfers = [depthIndex.buffer];
        if (compact) transfers.push(compact.buffer);
        self.postMessage({ depthIndex, vertexCount, compact, patrol }, transfers);
    }

    function processPlyBuffer(inputBuffer) {
        const ubuf = new Uint8Array(inputBuffer);
        // 10KB ought to be enough for a header...
        const header = new TextDecoder().decode(ubuf.slice(0, 1024 * 10));
        const header_end = "end_header\n";
        const header_end_index = header.indexOf(header_end);
        if (header_end_index < 0)
            throw new Error("Unable to read .ply file header");
        const vertexCount = parseInt(/element vertex (\d+)\n/.exec(header)[1]);
        console.log("Vertex Count", vertexCount);
        let row_offset = 0,
            offsets = {},
            types = {};
        const TYPE_MAP = {
            double: "getFloat64",
            int: "getInt32",
            uint: "getUint32",
            float: "getFloat32",
            short: "getInt16",
            ushort: "getUint16",
            uchar: "getUint8",
        };
        for (let prop of header
            .slice(0, header_end_index)
            .split("\n")
            .filter((k) => k.startsWith("property "))) {
            const [p, type, name] = prop.split(" ");
            const arrayType = TYPE_MAP[type] || "getInt8";
            types[name] = arrayType;
            offsets[name] = row_offset;
            row_offset += parseInt(arrayType.replace(/[^\d]/g, "")) / 8;
        }
        console.log("Bytes per row", row_offset, types, offsets);

        let dataView = new DataView(
            inputBuffer,
            header_end_index + header_end.length,
        );
        let row = 0;
        const attrs = new Proxy(
            {},
            {
                get(target, prop) {
                    if (!types[prop]) throw new Error(prop + " not found");
                    return dataView[types[prop]](
                        row * row_offset + offsets[prop],
                        true,
                    );
                },
            },
        );

        console.time("calculate importance");
        let sizeList = new Float32Array(vertexCount);
        let sizeIndex = new Uint32Array(vertexCount);
        for (row = 0; row < vertexCount; row++) {
            sizeIndex[row] = row;
            if (!types["scale_0"]) continue;
            const size =
                Math.exp(attrs.scale_0) *
                Math.exp(attrs.scale_1) *
                Math.exp(attrs.scale_2);
            const opacity = 1 / (1 + Math.exp(-attrs.opacity));
            sizeList[row] = size * opacity;
        }
        console.timeEnd("calculate importance");

        sizeIndex.sort((b, a) => sizeList[a] - sizeList[b]);

        // 6*4 + 4 + 4 = 8*4
        // XYZ - Position (Float32)
        // XYZ - Scale (Float32)
        // RGBA - colors (uint8)
        // IJKL - quaternion/rot (uint8)
        const rowLength = 3 * 4 + 3 * 4 + 4 + 4;
        const buffer = new ArrayBuffer(rowLength * vertexCount);

        console.time("build buffer");
        for (let j = 0; j < vertexCount; j++) {
            row = sizeIndex[j];

            const position = new Float32Array(buffer, j * rowLength, 3);
            const scales = new Float32Array(buffer, j * rowLength + 4 * 3, 3);
            const rgba = new Uint8ClampedArray(
                buffer,
                j * rowLength + 4 * 3 + 4 * 3,
                4,
            );
            const rot = new Uint8ClampedArray(
                buffer,
                j * rowLength + 4 * 3 + 4 * 3 + 4,
                4,
            );

            if (types["scale_0"]) {
                const qlen = Math.sqrt(
                    attrs.rot_0 ** 2 +
                    attrs.rot_1 ** 2 +
                    attrs.rot_2 ** 2 +
                    attrs.rot_3 ** 2,
                );

                rot[0] = (attrs.rot_0 / qlen) * 128 + 128;
                rot[1] = (attrs.rot_1 / qlen) * 128 + 128;
                rot[2] = (attrs.rot_2 / qlen) * 128 + 128;
                rot[3] = (attrs.rot_3 / qlen) * 128 + 128;

                scales[0] = Math.exp(attrs.scale_0);
                scales[1] = Math.exp(attrs.scale_1);
                scales[2] = Math.exp(attrs.scale_2);
            } else {
                scales[0] = 0.01;
                scales[1] = 0.01;
                scales[2] = 0.01;

                rot[0] = 255;
                rot[1] = 0;
                rot[2] = 0;
                rot[3] = 0;
            }

            position[0] = attrs.x;
            position[1] = attrs.y;
            position[2] = attrs.z;
            if (types["f_dc_0"]) {
                const SH_C0 = 0.28209479177387814;
                rgba[0] = (0.5 + SH_C0 * attrs.f_dc_0) * 255;
                rgba[1] = (0.5 + SH_C0 * attrs.f_dc_1) * 255;
                rgba[2] = (0.5 + SH_C0 * attrs.f_dc_2) * 255;
                // (0.8, 1.0, 1.2);
            } else {
                rgba[0] = attrs.red;
                rgba[1] = attrs.green;
                rgba[2] = attrs.blue
            }
            if (types["opacity"]) {
                rgba[3] = (1 / (1 + Math.exp(-attrs.opacity))) * 255;
            } else {
                rgba[3] = 255;
            }
        }
        console.timeEnd("build buffer");
        return buffer;
    }

    const throttledSort = () => {
        if (!sortRunning) {
            sortRunning = true;
            let lastView = viewProj;
            runSort(lastView);
            setTimeout(() => {
                sortRunning = false;
                if (lastView !== viewProj) {
                    throttledSort();
                }
            }, 0);
        }
    };

    let sortRunning;
    self.onmessage = (e) => {
        if(e.data.parts){append(e.data.parts);return;}
        if(e.data.ply||e.data.buffer)packed=false;
        if (e.data.ply) {
            vertexCount = 0;
            runSort(viewProj);
            buffer = processPlyBuffer(e.data.ply);
            vertexCount = Math.floor(buffer.byteLength / rowLength);
            postMessage({ buffer: buffer });
        } else if (e.data.buffer) {
            buffer = e.data.buffer;
            lastVertexCount = -1;
            vertexCount = e.data.vertexCount;
        } else if (e.data.vertexCount) {
            vertexCount = e.data.vertexCount;
        } else if (e.data.view) {
            patrol = e.data.patrol;
            viewProj = e.data.view;
            throttledSort();
        }
    };
}

const vertexShaderSource = `
#version 300 es
precision highp float;
precision highp int;

uniform highp usampler2D u_texture;
uniform mat4 projection, view;
uniform vec2 focal;
uniform vec2 viewport;

in vec2 position;
in int index;

out vec4 vColor;
out vec2 vPosition;

void main () {
    uvec4 cen = texelFetch(u_texture, ivec2((uint(index) & 0x3ffu) << 1, uint(index) >> 10), 0);
    vec4 cam = view * vec4(uintBitsToFloat(cen.xyz), 1);
    vec4 pos2d = projection * cam;

    float clip = 1.2 * pos2d.w;
    if (pos2d.z < -clip || pos2d.x < -clip || pos2d.x > clip || pos2d.y < -clip || pos2d.y > clip) {
        gl_Position = vec4(0.0, 0.0, 2.0, 1.0);
        return;
    }

    uvec4 cov = texelFetch(u_texture, ivec2(((uint(index) & 0x3ffu) << 1) | 1u, uint(index) >> 10), 0);
    vec2 u1 = unpackHalf2x16(cov.x), u2 = unpackHalf2x16(cov.y), u3 = unpackHalf2x16(cov.z);
    mat3 Vrk = mat3(u1.x, u1.y, u2.x, u1.y, u2.y, u3.x, u2.x, u3.x, u3.y);

    mat3 J = mat3(
        focal.x / cam.z, 0., -(focal.x * cam.x) / (cam.z * cam.z),
        0., -focal.y / cam.z, (focal.y * cam.y) / (cam.z * cam.z),
        0., 0., 0.
    );

    mat3 T = transpose(mat3(view)) * J;
    mat3 cov2d = transpose(T) * Vrk * T;

    float mid = (cov2d[0][0] + cov2d[1][1]) / 2.0;
    float radius = length(vec2((cov2d[0][0] - cov2d[1][1]) / 2.0, cov2d[0][1]));
    float lambda1 = mid + radius, lambda2 = mid - radius;

    if (lambda2 <= 0.0) {
        gl_Position = vec4(0.0, 0.0, 2.0, 1.0);
        return;
    }
    vec2 diagonalVector = normalize(vec2(cov2d[0][1], lambda1 - cov2d[0][0]));
    vec2 majorAxis = min(sqrt(2.0 * lambda1), 1024.0) * diagonalVector;
    vec2 minorAxis = min(sqrt(2.0 * lambda2), 1024.0) * vec2(diagonalVector.y, -diagonalVector.x);

    vColor = clamp(pos2d.z/pos2d.w+1.0, 0.0, 1.0) * vec4((cov.w) & 0xffu, (cov.w >> 8) & 0xffu, (cov.w >> 16) & 0xffu, (cov.w >> 24) & 0xffu) / 255.0;
    vPosition = position;

    vec2 vCenter = vec2(pos2d) / pos2d.w;
    gl_Position = vec4(
        vCenter
        + position.x * majorAxis / viewport
        + position.y * minorAxis / viewport, 0.0, 1.0);

}
`.trim();

const fragmentShaderSource = `
#version 300 es
precision highp float;

in vec4 vColor;
in vec2 vPosition;

out vec4 fragColor;

void main () {
    float A = -dot(vPosition, vPosition);
    if (A < -4.0) discard;
    float B = exp(A) * vColor.a;
    fragColor = vec4(B * vColor.rgb, B);
    // fragColor = vec4(B * vColor.rgb * vec3(0.8, 1.0, 1.2), B);
}

`.trim();

const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

function linkedView() {
    try {
        const v = JSON.parse(decodeURIComponent(location.hash.slice(1)));
        if (Array.isArray(v) && v.length === 16 && v.every(Number.isFinite)) return v;
    } catch { /* An ordinary section anchor. */ }
}

async function main(canvas) {
    // Default pose of yellow.splat. Keep in sync with patrolIndices.
    const angle = Math.PI / 6;
    const base_viewmat = [
        1, 0, 0, 0,
        0, Math.cos(angle), Math.sin(angle), 0,
        0, -Math.sin(angle), Math.cos(angle), 0,
        0, 0, 5.4, 1,
    ];

    const scale = 4;
    let viewMatrix = linkedView() || base_viewmat;
    const tour = { yaw: .12, pitch: .024, pivot: 4.25, period: 26000 };
    let automatic = viewMatrix === base_viewmat;
    let animate = automatic && !reducedMotion.matches;
    let tourTime = 0, previousTime = null;
    let compactCount = 0, compactSize, compactBound = false;
    const basePivot = translate4(invert4(base_viewmat), 0, 0, tour.pivot);
    let projectionMatrix;
    const rowLength = 32;
    const gl = canvas.getContext("webgl2", { antialias: false });
    if (!gl) return;

    const vertexShader = gl.createShader(gl.VERTEX_SHADER);
    gl.shaderSource(vertexShader, vertexShaderSource);
    gl.compileShader(vertexShader);
    if (!gl.getShaderParameter(vertexShader, gl.COMPILE_STATUS))
        throw new Error(gl.getShaderInfoLog(vertexShader));

    const fragmentShader = gl.createShader(gl.FRAGMENT_SHADER);
    gl.shaderSource(fragmentShader, fragmentShaderSource);
    gl.compileShader(fragmentShader);
    if (!gl.getShaderParameter(fragmentShader, gl.COMPILE_STATUS))
        throw new Error(gl.getShaderInfoLog(fragmentShader));

    const program = gl.createProgram();
    gl.attachShader(program, vertexShader);
    gl.attachShader(program, fragmentShader);
    gl.linkProgram(program);
    gl.useProgram(program);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS))
        throw new Error(gl.getProgramInfoLog(program));

    gl.disable(gl.DEPTH_TEST); // Disable depth testing

    // Enable blending
    gl.enable(gl.BLEND);
    gl.blendFuncSeparate(
        gl.ONE_MINUS_DST_ALPHA,
        gl.ONE,
        gl.ONE_MINUS_DST_ALPHA,
        gl.ONE,
    );
    gl.blendEquationSeparate(gl.FUNC_ADD, gl.FUNC_ADD);

    const u_projection = gl.getUniformLocation(program, "projection");
    const u_viewport = gl.getUniformLocation(program, "viewport");
    const u_focal = gl.getUniformLocation(program, "focal");
    const u_view = gl.getUniformLocation(program, "view");

    // positions
    const triangleVertices = new Float32Array([-2, -2, 2, -2, 2, 2, -2, 2]);
    const vertexBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vertexBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, triangleVertices, gl.STATIC_DRAW);
    const a_position = gl.getAttribLocation(program, "position");
    gl.enableVertexAttribArray(a_position);
    gl.bindBuffer(gl.ARRAY_BUFFER, vertexBuffer);
    gl.vertexAttribPointer(a_position, 2, gl.FLOAT, false, 0, 0);

    var texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);

    var u_textureLocation = gl.getUniformLocation(program, "u_texture");
    gl.uniform1i(u_textureLocation, 0);

    const compactBuffer = gl.createBuffer();
    const indexBuffer = gl.createBuffer();
    const a_index = gl.getAttribLocation(program, "index");
    gl.enableVertexAttribArray(a_index);
    gl.bindBuffer(gl.ARRAY_BUFFER, indexBuffer);
    gl.vertexAttribIPointer(a_index, 1, gl.INT, false, 0, 0);
    gl.vertexAttribDivisor(a_index, 1);

    const url = URL.createObjectURL(new Blob(["(", createWorker.toString(), ")(self)"],
        { type: "application/javascript" }));
    const worker = new Worker(url);
    URL.revokeObjectURL(url);

    let vertexCount = 0, frameId = 0, timer = 0;
    let visible = false, failed = false, pendingSort = true;
    const fallback = () => {
        failed = true;
        worker.terminate();
        canvas.classList.remove("ready");
        clearTimeout(timer);
        cancelAnimationFrame(frameId);
    };
    canvas.addEventListener("webglcontextlost", fallback);
    worker.onerror = fallback;

    const limits=[1152,1440,1728,1920,Infinity];
    let level=-1,requested=-1,waiting=false,local=false;
    const needed=()=>limits.findIndex(w=>canvas.clientWidth<=w && canvas.clientHeight<=Math.min(316,Math.ceil(w/6)));
    const layerForSize=()=>{const i=needed();return i<0?5:i};
    const read=async i=>{
        const id='gold'+i;
        const response = await fetch('assets/gs/' + id + '.bin', {priority: automatic ? 'low' : 'auto'});
        if (!response.ok) throw Error("Ginkgo HTTP " + response.status);
        const blob = await response.blob();
        return new Response(blob.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    };
    async function loadTo(target){
        if(local||failed||target<=level)return;
        requested=Math.max(requested,target);
        if(waiting)return;
        waiting=true;
        try{
            while(!local&&!failed&&level<requested){
                const end=requested;
                const parts=await Promise.all(Array.from({length:end-level},(_,i)=>read(level+1+i)));
                if(local||failed)return;
                worker.postMessage({parts},parts);
                level=end;
                requestDraw(true);
            }
        }catch(e){
            console.warn(e);requested=level;
            if(level<0)fallback();
            else if(!automatic)resetCamera();
            else if(level>=layerForSize())requestDraw(false);
            canvas.style.cursor='';
        }finally{waiting=false}
    }

    function requestDraw(sort = true) {
        clearTimeout(timer);
        pendingSort ||= sort;
        if (!frameId && !failed && visible && !document.hidden && projectionMatrix)
            frameId = requestAnimationFrame(draw);
    }

    const resize = () => {
        const canvasWidth = canvas.offsetWidth;
        const canvasHeight = canvas.offsetHeight;
        if (!canvasWidth || !canvasHeight) return;

        gl.uniform2fv(u_focal, new Float32Array([camera.fx, camera.fy]));

        projectionMatrix = getProjectionMatrix(
            camera.fx,
            camera.fy,
            canvasWidth,
            canvasHeight,
        );

        gl.uniform2fv(u_viewport, new Float32Array([canvasWidth, canvasHeight]));
        gl.canvas.width = canvasWidth;
        gl.canvas.height = canvasHeight;
        if(!local&&level>=0&&level<layerForSize()){
            canvas.classList.remove('ready');
            loadTo(layerForSize());
        }
        gl.viewport(0, 0, gl.canvas.width, gl.canvas.height);

        gl.uniformMatrix4fv(u_projection, false, projectionMatrix);
    };

    new ResizeObserver(() => {
        resize();
        requestDraw();
    }).observe(canvas);
    new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting && entry.intersectionRatio > 0;
        previousTime = null;
        requestDraw();
    }, { threshold: [0, .01] }).observe(canvas);
    document.addEventListener("visibilitychange", () => {
        previousTime = null;
        requestDraw();
    });
    reducedMotion.addEventListener("change", () => {
        if (automatic) resetCamera();
    });
    resize();

    let nextTexture=null;
    worker.onmessage = (e) => {
        if (e.data.buffer) {
            const splatData = new Uint8Array(e.data.buffer);
            const blob = new Blob([splatData.buffer], {
                type: "application/octet-stream",
            });
            const link = document.createElement("a");
            link.download = "model.splat";
            link.href = URL.createObjectURL(blob);
            document.body.appendChild(link);
            link.click();
            link.remove();
            setTimeout(() => URL.revokeObjectURL(link.href), 60000);
        } else if(e.data.seeds){seeds=e.data.seeds;} else if (e.data.texdata) {
            nextTexture=e.data;
        } else if (e.data.depthIndex) {
          if(nextTexture){
            const { texdata, texwidth, texheight } = nextTexture;
            nextTexture=null;
            gl.bindTexture(gl.TEXTURE_2D, texture);
            gl.texParameteri(
                gl.TEXTURE_2D,
                gl.TEXTURE_WRAP_S,
                gl.CLAMP_TO_EDGE,
            );
            gl.texParameteri(
                gl.TEXTURE_2D,
                gl.TEXTURE_WRAP_T,
                gl.CLAMP_TO_EDGE,
            );
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);

            gl.texImage2D(
                gl.TEXTURE_2D,
                0,
                gl.RGBA32UI,
                texwidth,
                texheight,
                0,
                gl.RGBA_INTEGER,
                gl.UNSIGNED_INT,
                texdata,
            );
            gl.activeTexture(gl.TEXTURE0);
            gl.bindTexture(gl.TEXTURE_2D, texture);
          }
            const { depthIndex, compact, patrol } = e.data;
            compactSize = patrol;
            compactCount = compact?.length || 0;
            if (compactCount) {
                gl.bindBuffer(gl.ARRAY_BUFFER, compactBuffer);
                gl.bufferData(gl.ARRAY_BUFFER, compact, gl.STATIC_DRAW);
            }
            gl.bindBuffer(gl.ARRAY_BUFFER, indexBuffer);
            gl.bufferData(gl.ARRAY_BUFFER, depthIndex, gl.DYNAMIC_DRAW);
            vertexCount = e.data.vertexCount;
            canvas.dataset.count=vertexCount;
            if(vertexCount===892743)canvas.style.cursor='';
            requestDraw(false);
        }
    };

    function setView(matrix) {
        if(!local&&vertexCount<892743){canvas.style.cursor='progress';loadTo(5)}
        hand=false;
        automatic = animate = false;
        viewMatrix = matrix;
        requestDraw();
    }
    // With the initial records, move along the same camera path as the tour.
    // Shift-drag, right-drag and pinch still opt into the unrestricted scene.
    let phaseAtDraw = 0, hand = false;
    function tourPose(phase){
        phaseAtDraw=phase;
        let world=rotate4(basePivot,tour.yaw*Math.sin(phase),0,1,0);
        world=rotate4(world,tour.pitch*Math.sin(2*phase),1,0,0);
        return invert4(translate4(world,0,0,-tour.pivot));
    }
    function scrub(px){
        if(!px||!vertexCount)return;
        const direction=Math.cos(phaseAtDraw)<0?-1:1;
        const position=Math.sin(phaseAtDraw)+px*3.2/canvas.clientWidth;
        const phase=Math.asin(Math.max(-.99999,Math.min(.99999,position)));
        hand=true;
        animate=false;
        viewMatrix=tourPose(direction>0?phase:Math.PI-phase);
        requestDraw(true);
    }
    function resetCamera() {
        hand=false;
        phaseAtDraw=0;
        viewMatrix = base_viewmat;
        automatic = true;
        animate = automatic && !reducedMotion.matches;
        tourTime = 0;
        previousTime = null;
        requestDraw();
    }
    canvas.addEventListener("dblclick", resetCamera);
    let startX, startY, down, onPath;
    // Keep one drag on the same controls even if the full model arrives mid-gesture.
    function beginDrag(){
        onPath=automatic && !local && vertexCount<892743;
        if(onPath && warmStarted && !waiting && level<5)loadTo(5);
    }
    canvas.addEventListener("mousedown", (e) => {
        e.preventDefault();
        startX = e.clientX;
        startY = e.clientY;
        beginDrag();
        down = e.button === 1 ? 3 : e.button === 2 ? 2 : 1;
    });
    canvas.addEventListener("contextmenu", (e) => {
        e.preventDefault();
        startX = e.clientX;
        startY = e.clientY;
        down = 2;
    });

    canvas.addEventListener("mousemove", (e) => {
        if (!down || (e.clientX === startX && e.clientY === startY)) return;
        e.preventDefault();
        if(down===1 && onPath && automatic && !local && !e.shiftKey){
            scrub(e.clientX-startX);
            startX=e.clientX;startY=e.clientY;
            return;
        }
        if (down == 1) {
            let inv = invert4(viewMatrix);
            let dx = (5 * (e.clientX - startX)) / innerWidth;
            let dy = (5 * (e.clientY - startY)) / innerHeight;
            let d = scale;

            inv = translate4(inv, 0, 0, d);
            inv = rotate4(inv, dx, 0, 1, 0);
            inv = rotate4(inv, -dy, 1, 0, 0);
            inv = translate4(inv, 0, 0, -d);
            // let postAngle = Math.atan2(inv[0], inv[10])
            // inv = rotate4(inv, postAngle - preAngle, 0, 0, 1)
            // console.log(postAngle)
            setView(invert4(inv));

            startX = e.clientX;
            startY = e.clientY;
        } else if (down == 2) {
            let inv = invert4(viewMatrix);
            // inv = rotateY(inv, );
            // let preY = inv[13];
            inv = translate4(
                inv,
                (-10 * (e.clientX - startX)) / innerWidth,
                (-10 * (e.clientY - startY)) / innerHeight,
                0,
            );
            // inv[13] = preY;
            setView(invert4(inv));

            startX = e.clientX;
            startY = e.clientY;
        } else if (down == 3) {
            let inv = invert4(viewMatrix);
            // inv = rotateY(inv, );
            // let preY = inv[13];
            inv = translate4(
                inv,
                0,
                0,
                (10 * (e.clientY - startY)) / innerHeight,
            );
            // inv[13] = preY;
            setView(invert4(inv));

            startX = e.clientX;
            startY = e.clientY;

        }
    });
    canvas.addEventListener("mouseup", (e) => {
        e.preventDefault();
        down = false;
        startX = 0;
        startY = 0;
    });

    window.addEventListener('mouseout', (e) => {
        // Cursor has moved out of the window
        e.preventDefault();

        down = false;
        startX = 0;
        startY = 0;
    });
    canvas.addEventListener("wheel", (e) => {
        if (e.ctrlKey || e.metaKey) {
            e.preventDefault();
            let inv = invert4(viewMatrix);
            inv = translate4(inv, 0, 0, -(e.deltaY / innerHeight) * 10);
            setView(invert4(inv));
            return;
        }
    });


    let altX = 0,
        altY = 0;
    canvas.addEventListener(
        "touchstart",
        (e) => {
            e.preventDefault();
            if (e.touches.length === 1) {
                beginDrag();
                startX = e.touches[0].clientX;
                startY = e.touches[0].clientY;
                down = 1;
            } else if (e.touches.length === 2) {
                startX = e.touches[0].clientX;
                altX = e.touches[1].clientX;
                startY = e.touches[0].clientY;
                altY = e.touches[1].clientY;
                down = 1;
            }
        },
        { passive: false },
    );
    canvas.addEventListener(
        "touchmove",
        (e) => {
            e.preventDefault();
            if(e.touches.length===1 && down && onPath && automatic && !local){
                scrub(e.touches[0].clientX-startX);
                startX=e.touches[0].clientX;startY=e.touches[0].clientY;
                return;
            }
            if (e.touches.length === 1 && down) {
                let inv = invert4(viewMatrix);
                let dx = (4 * (e.touches[0].clientX - startX)) / innerWidth;
                let dy = (4 * (e.touches[0].clientY - startY)) / innerHeight;

                let d = scale;
                inv = translate4(inv, 0, 0, d);
                // inv = translate4(inv,  -x, -y, -z);
                // inv = translate4(inv,  x, y, z);
                inv = rotate4(inv, -dx, 0, 1, 0);
                inv = rotate4(inv, dy, 1, 0, 0);
                inv = translate4(inv, 0, 0, -d);

                setView(invert4(inv));

                startX = e.touches[0].clientX;
                startY = e.touches[0].clientY;
            } else if (e.touches.length === 2) {
                const dtheta =
                    Math.atan2(startY - altY, startX - altX) -
                    Math.atan2(
                        e.touches[0].clientY - e.touches[1].clientY,
                        e.touches[0].clientX - e.touches[1].clientX,
                    );
                const dscale =
                    Math.hypot(startX - altX, startY - altY) /
                    Math.hypot(
                        e.touches[0].clientX - e.touches[1].clientX,
                        e.touches[0].clientY - e.touches[1].clientY,
                    );
                const dx =
                    (e.touches[0].clientX +
                        e.touches[1].clientX -
                        (startX + altX)) /
                    2;
                const dy =
                    (e.touches[0].clientY +
                        e.touches[1].clientY -
                        (startY + altY)) /
                    2;
                let inv = invert4(viewMatrix);
                // inv = translate4(inv,  0, 0, d);
                inv = rotate4(inv, dtheta, 0, 0, 1);

                inv = translate4(inv, -dx / innerWidth, -dy / innerHeight, 0);

                // let preY = inv[13];
                inv = translate4(inv, 0, 0, 3 * (1 - dscale));
                // inv[13] = preY;

                setView(invert4(inv));

                startX = e.touches[0].clientX;
                altX = e.touches[1].clientX;
                startY = e.touches[0].clientY;
                altY = e.touches[1].clientY;
            }
        },
        { passive: false },
    );
    canvas.addEventListener(
        "touchend",
        (e) => {
            e.preventDefault();
            down = false;
            startX = 0;
            startY = 0;
        },
        { passive: false },
    );

    let warmStarted=false;
    function warm(){
        if(warmStarted || failed || local || !automatic || level>=5 ||
           !visible || document.hidden || !canvas.offsetWidth || navigator.connection?.saveData)return;
        warmStarted=true;
        loadTo(5);
    }
    function draw(now) {
        frameId = 0;
        if (!visible || document.hidden || failed || !canvas.offsetWidth) return;
        if (vertexCount && animate) {
            if (previousTime !== null) tourTime += Math.min(150, now - previousTime);
            previousTime = now;
            const phase = 2 * Math.PI * tourTime / tour.period;
            viewMatrix=tourPose(phase);
            // The whole path is within the depth sort tolerance of the default view.
            timer = setTimeout(() => requestDraw(false), 58);
        }
        // Round the conservative bounds up to avoid sorting a million points
        // for every pixel of a window resize.
        const halfX = .605 * Math.ceil(canvas.width / 64) * 64 / camera.fx;
        const halfY = .605 * canvas.height / camera.fy;
        if (pendingSort) {
            const view = multiply4(projectionMatrix, (animate||hand) ? base_viewmat : viewMatrix);
            const patrol = (animate||hand) ? { ...tour, halfX, halfY } : null;
            worker.postMessage({ view, patrol });
            pendingSort = false;
        }
        if(!vertexCount||(!local&&(!automatic&&vertexCount<892743||layerForSize()>level))) return;
        const compact = (animate||hand) && compactCount > 0 &&
            compactSize.halfX >= halfX && compactSize.halfY >= halfY;
        if (compact !== compactBound) {
            gl.bindBuffer(gl.ARRAY_BUFFER, compact ? compactBuffer : indexBuffer);
            gl.vertexAttribIPointer(a_index, 1, gl.INT, 0, 0);
            compactBound = compact;
        }
        gl.uniformMatrix4fv(u_view, false, viewMatrix);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.drawArraysInstanced(gl.TRIANGLE_FAN, 0, 4, compact ? compactCount : vertexCount);
        if (!canvas.classList.contains("ready")) {
            if (gl.isContextLost() || gl.getError() !== gl.NO_ERROR) return fallback();
            canvas.classList.add("ready");
        }
        // Start the low-priority requests only after the first 3D frame.
        if(!warmStarted && automatic && !local && level<5)requestAnimationFrame(warm);
    }

    const selectFile = (file) => {
        local=true;
        const fr = new FileReader();
        if (/\.json$/i.test(file.name)) {
            fr.onload = () => {
                cameras = JSON.parse(fr.result);
                setView(getViewMatrix(cameras[0]));
                projectionMatrix = getProjectionMatrix(
                    camera.fx,
                    camera.fy,
                    canvas.width,
                    canvas.height,
                );
                gl.uniformMatrix4fv(u_projection, false, projectionMatrix);

                console.log("Loaded Cameras");
            };
            fr.readAsText(file);
        } else {
            automatic = animate = false;
            fr.onload = () => {
                const splatData = new Uint8Array(fr.result);
                console.log("Loaded", Math.floor(splatData.length / rowLength));

                if (
                    splatData[0] == 112 &&
                    splatData[1] == 108 &&
                    splatData[2] == 121 &&
                    splatData[3] == 10
                ) {
                    // ply file magic header means it should be handled differently
                    worker.postMessage({ ply: splatData.buffer });
                } else {
                    worker.postMessage({
                        buffer: splatData.buffer,
                        vertexCount: Math.floor(splatData.length / rowLength),
                    });
                }
                requestDraw();
            };
            fr.readAsArrayBuffer(file);
        }
    };

    window.addEventListener("hashchange", () => {
        const view = linkedView();
        if (view) setView(view);
    });

    // Keep the viewer's local file support confined to the 3D canvas.
    canvas.addEventListener("dragover", (e) => {
        if (e.dataTransfer?.types.includes("Files")) e.preventDefault();
    });
    canvas.addEventListener("drop", (e) => {
        const file = e.dataTransfer?.files[0];
        if (!file) return;
        e.preventDefault();
        if (/\.(ply|splat|json)$/i.test(file.name)) selectFile(file);
    });

    let seeds=[];
    leaves.goldenPoint = target => {
        if (!canvas.classList.contains("ready")) return;
        const w = canvas.clientWidth, h = canvas.clientHeight;
        const v = viewMatrix;
        const safeLeft = document.getElementById("header").getBoundingClientRect().right + 75;
        const points = [];
        for (const {x,y,z,rgb} of seeds) {
            const d = v[2]*x + v[6]*y + v[10]*z + v[14];
            if (d <= 0) continue;
            const u = w/2 + camera.fx * (v[0]*x + v[4]*y + v[8]*z + v[12])/d;
            const t = h/2 + camera.fy * (v[1]*x + v[5]*y + v[9]*z + v[13])/d;
            if (u > safeLeft && u < w - 90 && Math.abs(u-target) < 305 &&
                t > Math.max(28, h*.44) && t < h-8) points.push({x:u,y:t,rgb});
        }
        return points[Math.floor(Math.random()*points.length)];
    };
    loadTo(automatic?layerForSize():5);
}

const leaves = document.getElementById("leaves");

function loadScene() {
    if (navigator.connection?.saveData||!window.DecompressionStream) return;
    main(document.getElementById("canvas")).catch(console.warn);
}

const headerObserver = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting || !entry.target.offsetWidth) return;
    headerObserver.disconnect();
    loadScene();
});
// Wait for the initial anchor jump before deciding to load the model.
function observeHeader(){requestAnimationFrame(()=>headerObserver.observe(leaves))}
if(document.readyState==='complete')observeHeader();else window.addEventListener('load',observeHeader);

import("./ginkgo.js?v=0e46b089aede").then(({scatter}) => scatter()).catch(console.warn);
