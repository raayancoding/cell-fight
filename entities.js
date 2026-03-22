class Entity {
    constructor(scene, x, y, z, size, color) {
        this.scene = scene;
        this.size = size;
        this.baseSize = size;
        this.geometry = this.createGeometry(size);
        this.material = new THREE.MeshPhongMaterial({ color: color, shininess: 30 });
        this.mesh = new THREE.Mesh(this.geometry, this.material);
        this.mesh.position.set(x, 1, z);
        this.mesh.castShadow = true;
        this.mesh.receiveShadow = true;
        scene.add(this.mesh);
        this.vx = 0;
        this.vy = 0;
        this.vz = 0;
    }

    createGeometry(size) {
        return new THREE.SphereGeometry(size, 16, 16);
    }

    update(deltaTime) {
        // If the size has changed (e.g., from eating), scale the mesh accordingly.
        const scale = this.size / this.baseSize;
        this.mesh.scale.set(scale, scale, scale);

        this.mesh.position.x += this.vx * deltaTime;
        this.mesh.position.y += this.vy * deltaTime;
        this.mesh.position.z += this.vz * deltaTime;
        // Keep in bounds
        this.mesh.position.x = Math.max(-350 + this.size, Math.min(350 - this.size, this.mesh.position.x));
        this.mesh.position.z = Math.max(-550 + this.size, Math.min(550 - this.size, this.mesh.position.z));
        this.mesh.position.y = 1; // Keep on plane
        // Animation
        this.mesh.rotation.y += deltaTime * 2;
    }

    remove() {
        this.scene.remove(this.mesh);
    }

    collidesWith(other) {
        const dx = this.mesh.position.x - other.mesh.position.x;
        const dy = this.mesh.position.y - other.mesh.position.y;
        const dz = this.mesh.position.z - other.mesh.position.z;
        const distance = Math.sqrt(dx * dx + dy * dy + dz * dz);
        return distance < this.size + other.size;
    }
}

class Player extends Entity {
    constructor(scene, x, y, z, size = 15) {
        super(scene, x, y, z, size, 0xff0000);
        this.targetX = x;
        this.targetZ = z;
        this.speed = 80;
        this.eyes = [];
        this.tentacles = [];
        this.createEyes();
        this.createTentacles();
    }

    createGeometry(size) {
        return new THREE.SphereGeometry(size, 16, 16);
    }

    createEyes() {
        const eyePositions = [[-12, 5, -10], [12, 5, -10]];
        eyePositions.forEach(pos => {
            const eyeGeo = new THREE.SphereGeometry(5, 8, 8);
            const eyeMat = new THREE.MeshPhongMaterial({ color: 0xffffff, shininess: 60 });
            const eye = new THREE.Mesh(eyeGeo, eyeMat);
            eye.position.set(pos[0], pos[1], pos[2]);
            this.mesh.add(eye);
            this.eyes.push(eye);
        });
    }

    createTentacles() {
        const tentacleCount = 6;
        const radius = this.size * 0.6;
        const length = this.size * 0.8;
        for (let i = 0; i < tentacleCount; i++) {
            const angle = (i / tentacleCount) * Math.PI * 2;
            const x = Math.cos(angle) * radius;
            const z = Math.sin(angle) * radius;
            const tentGeo = new THREE.ConeGeometry(this.size * 0.1, this.size * 2.0, 8);
            const tentMat = new THREE.MeshPhongMaterial({ color: 0x880000, shininess: 20 });
            const tent = new THREE.Mesh(tentGeo, tentMat);
            tent.position.set(x, 0, z);
            tent.rotation.x = Math.PI / 2;
            this.mesh.add(tent);
            this.tentacles.push(tent);
        }
    }

    setTarget(x, z) {
        this.targetX = x;
        this.targetZ = z;
    }

    update(deltaTime) {
        const dx = this.targetX - this.mesh.position.x;
        const dz = this.targetZ - this.mesh.position.z;
        const distance = Math.sqrt(dx * dx + dz * dz);
        if (distance > 5) {
            this.vx = (dx / distance) * this.speed;
            this.vz = (dz / distance) * this.speed;
        } else {
            this.vx = 0;
            this.vz = 0;
        }
        super.update(deltaTime);
        // Animate tentacles
        this.tentacles.forEach((tent, i) => {
            tent.rotation.z = Math.sin(Date.now() * 0.005 + i) * 0.2;
        });
    }
}

class EvolvedCreature extends Entity {
    constructor(scene, x, y, z, size = 25) {
        super(scene, x, y, z, size, 0xff6600);
        this.targetX = x;
        this.targetZ = z;
        this.speed = 100;
        this.limbs = [];
        this.eyes = [];
        this.tail = null;
        this.createLimbs();
        this.createEyes();
        this.createTail();
    }

    createGeometry(size) {
        return new THREE.SphereGeometry(size, 16, 16);
    }

    createLimbs() {
        const limbPositions = [
            { offset: [-30, 5, -25], scale: [20, 45, 20] },
            { offset: [30, 5, -25], scale: [20, 45, 20] },
            { offset: [-35, 15, 0], scale: [20, 50, 20] },
            { offset: [35, 15, 0], scale: [20, 50, 20] }
        ];
        limbPositions.forEach(limb => {
            const limbGeometry = new THREE.BoxGeometry(limb.scale[0], limb.scale[1], limb.scale[2]);
            const limbMaterial = new THREE.MeshPhongMaterial({ color: 0x663300, shininess: 30 });
            const limbMesh = new THREE.Mesh(limbGeometry, limbMaterial);
            limbMesh.position.set(limb.offset[0], limb.offset[1], limb.offset[2]);
            limbMesh.castShadow = true;
            limbMesh.receiveShadow = true;
            this.mesh.add(limbMesh);
            this.limbs.push(limbMesh);
        });
    }

    createEyes() {
        const eyePositions = [[-10, 8, -12], [10, 8, -12]];
        eyePositions.forEach(pos => {
            const eyeGeo = new THREE.SphereGeometry(8, 8, 8);
            const eyeMat = new THREE.MeshPhongMaterial({ color: 0xffffff, shininess: 60 });
            const eye = new THREE.Mesh(eyeGeo, eyeMat);
            eye.position.set(pos[0], pos[1], pos[2]);
            this.mesh.add(eye);
            this.eyes.push(eye);
        });
    }

    createTail() {
        const tailGeo = new THREE.ConeGeometry(4, 30, 8);
        const tailMat = new THREE.MeshPhongMaterial({ color: 0xff8833, shininess: 30 });
        this.tail = new THREE.Mesh(tailGeo, tailMat);
        this.tail.position.set(0, 0, 35);
        this.tail.rotation.x = Math.PI / 2;
        this.tail.castShadow = true;
        this.mesh.add(this.tail);
    }

    setTarget(x, z) {
        this.targetX = x;
        this.targetZ = z;
    }

    update(deltaTime) {
        const dx = this.targetX - this.mesh.position.x;
        const dz = this.targetZ - this.mesh.position.z;
        const distance = Math.sqrt(dx * dx + dz * dz);
        if (distance > 5) {
            this.vx = (dx / distance) * this.speed;
            this.vz = (dz / distance) * this.speed;
        } else {
            this.vx = 0;
            this.vz = 0;
        }
        super.update(deltaTime);
        // Animate limbs
        this.limbs.forEach((limb, i) => {
            limb.rotation.z = Math.sin(Date.now() * 0.005 + i) * 0.3;
        });
        // Animate tail
        if (this.tail) {
            this.tail.rotation.z = Math.cos(Date.now() * 0.004) * 0.2;
        }
    }
}

class Enemy extends Entity {
    constructor(scene, x, y, z, size, health) {
        const colors = [0xFF6B6B, 0x4ECDC4, 0x95E1D3, 0xF38181, 0xAA96DA];
        const color = colors[Math.floor(Math.random() * colors.length)];
        super(scene, x, y, z, size, color);
        this.health = health;
        this.speed = 40;
        this.eyes = [];
        this.changeDirection();
        this.directionTimer = 0;
        this.createEyes();
    }

    createGeometry(size) {
        return new THREE.SphereGeometry(size, 12, 12);
    }

    createEyes() {
        const eyeGap = Math.max(3, this.size * 0.25);
        const eyePositions = [[-eyeGap, 2, -this.size * 0.3], [eyeGap, 2, -this.size * 0.3]];
        eyePositions.forEach(pos => {
            const eyeGeo = new THREE.SphereGeometry(Math.max(1.5, this.size * 0.15), 8, 8);
            const eyeMat = new THREE.MeshPhongMaterial({ color: 0x000000, shininess: 60 });
            const eye = new THREE.Mesh(eyeGeo, eyeMat);
            eye.position.set(pos[0], pos[1], pos[2]);
            this.mesh.add(eye);
            this.eyes.push(eye);
        });
    }

    changeDirection() {
        const angle = Math.random() * Math.PI * 2;
        this.vx = Math.cos(angle) * this.speed;
        this.vz = Math.sin(angle) * this.speed;
    }

    update(deltaTime) {
        this.directionTimer += deltaTime;
        if (this.directionTimer > 2) {
            this.changeDirection();
            this.directionTimer = 0;
        }
        super.update(deltaTime);
    }
}

class Food extends Entity {
    constructor(scene, x, y, z) {
        super(scene, x, y, z, Math.random() * 4 + 8, 0xffff00);  // 8-12 size, smaller than player
    }
}

class EnemyBacteria extends Entity {
    constructor(scene, x, y, z, size) {
        const colors = [0x00ff00, 0x008000, 0x00aa00, 0x00ff88, 0x88ff00];
        const color = colors[Math.floor(Math.random() * colors.length)];
        super(scene, x, y, z, size, color);
        this.speed = 50;
        this.eyes = [];
        this.tentacles = [];
        this.changeDirection();
        this.directionTimer = 0;
        this.createEyes();
        this.createTentacles();
    }

    createGeometry(size) {
        return new THREE.SphereGeometry(size, 16, 16);
    }

    createEyes() {
        const eyeGap = Math.max(3, this.size * 0.35);
        const eyePositions = [[-eyeGap, 2, -this.size * 0.4], [eyeGap, 2, -this.size * 0.4]];
        eyePositions.forEach(pos => {
            const eyeGeo = new THREE.SphereGeometry(Math.max(3, this.size * 0.2), 6, 6);
            const eyeMat = new THREE.MeshPhongMaterial({ color: 0x000000, shininess: 60 });
            const eye = new THREE.Mesh(eyeGeo, eyeMat);
            eye.position.set(pos[0], pos[1], pos[2]);
            this.mesh.add(eye);
            this.eyes.push(eye);
        });
    }

    createTentacles() {
        const numTentacles = Math.max(5, Math.floor(this.size / 10));
        for (let i = 0; i < numTentacles; i++) {
            const angle = (i / numTentacles) * Math.PI * 2;
            const x = Math.cos(angle) * (this.size * 0.5);
            const z = Math.sin(angle) * (this.size * 0.5);
            const tentGeo = new THREE.ConeGeometry(this.size * 0.15, this.size * 1.5, 6);
            const tentMat = new THREE.MeshPhongMaterial({ color: 0x004400, shininess: 20 });
            const tent = new THREE.Mesh(tentGeo, tentMat);
            tent.position.set(x, 0, z);
            tent.rotation.x = Math.PI / 2;
            tent.castShadow = true;
            this.mesh.add(tent);
            this.tentacles.push(tent);
        }
    }

    changeDirection() {
        const angle = Math.random() * Math.PI * 2;
        this.vx = Math.cos(angle) * this.speed;
        this.vz = Math.sin(angle) * this.speed;
    }

    update(deltaTime) {
        this.directionTimer += deltaTime;
        if (this.directionTimer > 2) {
            this.changeDirection();
            this.directionTimer = 0;
        }
        super.update(deltaTime);
        // Animate tentacles
        this.tentacles.forEach((tent, i) => {
            tent.rotation.z = Math.sin(Date.now() * 0.005 + i) * 0.15;
        });
    }
}

class Tree {
    constructor(scene, x, y, z) {
        this.scene = scene;
        this.trunk = new THREE.Mesh(
            new THREE.CylinderGeometry(8, 10, 40, 8),
            new THREE.MeshPhongMaterial({ color: 0x8B4513, shininess: 10 })
        );
        this.trunk.position.set(x, 20, z);
        this.trunk.castShadow = true;
        this.trunk.receiveShadow = true;
        scene.add(this.trunk);

        // Multiple leaf layers for 3D look
        this.leaves1 = new THREE.Mesh(
            new THREE.ConeGeometry(25, 20, 8),
            new THREE.MeshPhongMaterial({ color: 0x228B22, shininess: 20 })
        );
        this.leaves1.position.set(x, 45, z);
        this.leaves1.rotation.x = Math.PI;
        this.leaves1.castShadow = true;
        scene.add(this.leaves1);

        this.leaves2 = new THREE.Mesh(
            new THREE.ConeGeometry(20, 15, 8),
            new THREE.MeshPhongMaterial({ color: 0x32CD32, shininess: 20 })
        );
        this.leaves2.position.set(x, 50, z);
        this.leaves2.rotation.x = Math.PI;
        this.leaves2.castShadow = true;
        scene.add(this.leaves2);

        this.leaves3 = new THREE.Mesh(
            new THREE.ConeGeometry(15, 10, 8),
            new THREE.MeshPhongMaterial({ color: 0x006400, shininess: 20 })
        );
        this.leaves3.position.set(x, 55, z);
        this.leaves3.rotation.x = Math.PI;
        this.leaves3.castShadow = true;
        scene.add(this.leaves3);
    }

    remove() {
        this.scene.remove(this.trunk);
        this.scene.remove(this.leaves1);
        this.scene.remove(this.leaves2);
        this.scene.remove(this.leaves3);
    }
}

class Plant {
    constructor(scene, x, y, z) {
        this.scene = scene;
        this.stem = new THREE.Mesh(
            new THREE.CylinderGeometry(2, 3, 10, 6),
            new THREE.MeshPhongMaterial({ color: 0x654321, shininess: 5 })
        );
        this.stem.position.set(x, 5, z);
        this.stem.castShadow = true;
        scene.add(this.stem);

        // Bushy leaves
        this.bush = new THREE.Mesh(
            new THREE.SphereGeometry(8, 6, 6),
            new THREE.MeshPhongMaterial({ color: 0x228B22, shininess: 15 })
        );
        this.bush.position.set(x, 12, z);
        this.bush.castShadow = true;
        scene.add(this.bush);

        // Flowers
        this.flowers = [];
        for (let i = 0; i < 3; i++) {
            const flower = new THREE.Mesh(
                new THREE.SphereGeometry(2, 4, 4),
                new THREE.MeshPhongMaterial({ color: Math.random() > 0.5 ? 0xFF69B4 : 0xFFFF00, shininess: 30 })
            );
            const angle = (i / 3) * Math.PI * 2;
            flower.position.set(x + Math.cos(angle) * 5, 15, z + Math.sin(angle) * 5);
            flower.castShadow = true;
            scene.add(flower);
            this.flowers.push(flower);
        }
    }

    remove() {
        this.scene.remove(this.stem);
        this.scene.remove(this.bush);
        this.flowers.forEach(f => this.scene.remove(f));
    }
}

class Human {
    constructor(scene, x, y, z, isPlayer = false) {
        this.scene = scene;
        this.isPlayer = isPlayer;
        this.size = 20;

        const skinColor = 0xE8BEAC;
        const shirtColor = 0x3366CC;
        const pantsColor = 0x2F4F4F;

        this.body = new THREE.Mesh(
            new THREE.CylinderGeometry(5, 5, 14, 8),
            new THREE.MeshPhongMaterial({ color: shirtColor, shininess: 20 })
        );
        this.body.position.set(x, 7, z);
        this.body.castShadow = true;
        scene.add(this.body);

        this.head = new THREE.Mesh(
            new THREE.SphereGeometry(4.5, 12, 12),
            new THREE.MeshPhongMaterial({ color: skinColor, shininess: 30 })
        );
        this.head.position.set(x, 18, z);
        this.head.castShadow = true;
        scene.add(this.head);

        const hair = new THREE.Mesh(
            new THREE.SphereGeometry(4.2, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2),
            new THREE.MeshPhongMaterial({ color: 0x3D2314, shininess: 15 })
        );
        hair.position.set(x, 19.5, z);
        scene.add(hair);

        const leftEye = new THREE.Mesh(
            new THREE.SphereGeometry(0.6, 8, 8),
            new THREE.MeshPhongMaterial({ color: 0x2F4F4F, shininess: 60 })
        );
        leftEye.position.set(x - 1.5, 18.5, z - 3.5);
        scene.add(leftEye);

        const rightEye = new THREE.Mesh(
            new THREE.SphereGeometry(0.6, 8, 8),
            new THREE.MeshPhongMaterial({ color: 0x2F4F4F, shininess: 60 })
        );
        rightEye.position.set(x + 1.5, 18.5, z - 3.5);
        scene.add(rightEye);

        this.leftArm = new THREE.Mesh(
            new THREE.CylinderGeometry(1.2, 1, 10, 6),
            new THREE.MeshPhongMaterial({ color: skinColor, shininess: 20 })
        );
        this.leftArm.position.set(x - 6, 10, z);
        scene.add(this.leftArm);

        this.rightArm = new THREE.Mesh(
            new THREE.CylinderGeometry(1.2, 1, 10, 6),
            new THREE.MeshPhongMaterial({ color: skinColor, shininess: 20 })
        );
        this.rightArm.position.set(x + 6, 10, z);
        scene.add(this.rightArm);

        this.leftLeg = new THREE.Mesh(
            new THREE.CylinderGeometry(1.8, 1.5, 14, 6),
            new THREE.MeshPhongMaterial({ color: pantsColor, shininess: 15 })
        );
        this.leftLeg.position.set(x - 2.5, -7, z);
        scene.add(this.leftLeg);

        this.rightLeg = new THREE.Mesh(
            new THREE.CylinderGeometry(1.8, 1.5, 14, 6),
            new THREE.MeshPhongMaterial({ color: pantsColor, shininess: 15 })
        );
        this.rightLeg.position.set(x + 2.5, -7, z);
        scene.add(this.rightLeg);

        if (!isPlayer) {
            this.vx = 0;
            this.vz = 0;
        }
    }

    setTarget(x, z) {
        if (!this.isPlayer) return;
        this.targetX = x;
        this.targetZ = z;
    }

    update(deltaTime) {
        if (this.isPlayer) {
            const dx = this.targetX - this.body.position.x;
            const dz = this.targetZ - this.body.position.z;
            const distance = Math.sqrt(dx * dx + dz * dz);
            if (distance > 5) {
                this.vx = (dx / distance) * 50;
                this.vz = (dz / distance) * 50;
            } else {
                this.vx = 0;
                this.vz = 0;
            }
            this.body.position.x += this.vx * deltaTime;
            this.head.position.x += this.vx * deltaTime;
            this.leftArm.position.x += this.vx * deltaTime;
            this.rightArm.position.x += this.vx * deltaTime;
            this.leftLeg.position.x += this.vx * deltaTime;
            this.rightLeg.position.x += this.vx * deltaTime;

            this.body.position.z += this.vz * deltaTime;
            this.head.position.z += this.vz * deltaTime;
            this.leftArm.position.z += this.vz * deltaTime;
            this.rightArm.position.z += this.vz * deltaTime;
            this.leftLeg.position.z += this.vz * deltaTime;
            this.rightLeg.position.z += this.vz * deltaTime;
        }
    }

    remove() {
        this.scene.remove(this.body);
        this.scene.remove(this.head);
        this.scene.remove(this.leftArm);
        this.scene.remove(this.rightArm);
        this.scene.remove(this.leftLeg);
        this.scene.remove(this.rightLeg);
    }
}

class Tent {
    constructor(scene, x, y, z) {
        this.scene = scene;

        // Tent base
        this.base = new THREE.Mesh(
            new THREE.CylinderGeometry(15, 15, 20, 8),
            new THREE.MeshPhongMaterial({ color: 0x8B4513, shininess: 10 })
        );
        this.base.position.set(x, 10, z);
        scene.add(this.base);

        // Tent top
        this.top = new THREE.Mesh(
            new THREE.ConeGeometry(15, 15, 8),
            new THREE.MeshPhongMaterial({ color: 0x654321, shininess: 10 })
        );
        this.top.position.set(x, 25, z);
        scene.add(this.top);

        this.position = { x, y, z };
    }

    remove() {
        this.scene.remove(this.base);
        this.scene.remove(this.top);
    }
}

class Humanoid {
    constructor(scene, x, y, z) {
        this.scene = scene;
        this.size = 25;

        const alienSkin = 0x7B8F8F;

        this.body = new THREE.Mesh(
            new THREE.CylinderGeometry(6, 6, 16, 8),
            new THREE.MeshPhongMaterial({ color: alienSkin, shininess: 20 })
        );
        this.body.position.set(x, 8, z);
        scene.add(this.body);

        this.head = new THREE.Mesh(
            new THREE.SphereGeometry(5.5, 12, 12),
            new THREE.MeshPhongMaterial({ color: alienSkin, shininess: 30 })
        );
        this.head.position.set(x, 20, z);
        scene.add(this.head);

        const eye1 = new THREE.Mesh(
            new THREE.SphereGeometry(1.5, 8, 8),
            new THREE.MeshPhongMaterial({ color: 0x000000, shininess: 80, emissive: 0x222222 })
        );
        eye1.position.set(x - 2, 20.5, z - 4);
        scene.add(eye1);

        const eye2 = new THREE.Mesh(
            new THREE.SphereGeometry(1.5, 8, 8),
            new THREE.MeshPhongMaterial({ color: 0x000000, shininess: 80, emissive: 0x222222 })
        );
        eye2.position.set(x + 2, 20.5, z - 4);
        scene.add(eye2);

        this.leftArm = new THREE.Mesh(
            new THREE.CylinderGeometry(1.2, 1, 11, 6),
            new THREE.MeshPhongMaterial({ color: alienSkin, shininess: 20 })
        );
        this.leftArm.position.set(x - 6.5, 10, z);
        scene.add(this.leftArm);

        this.rightArm = new THREE.Mesh(
            new THREE.CylinderGeometry(1.2, 1, 11, 6),
            new THREE.MeshPhongMaterial({ color: alienSkin, shininess: 20 })
        );
        this.rightArm.position.set(x + 6.5, 10, z);
        scene.add(this.rightArm);

        this.leftLeg = new THREE.Mesh(
            new THREE.CylinderGeometry(2, 1.8, 14, 6),
            new THREE.MeshPhongMaterial({ color: 0x5a6a6a, shininess: 15 })
        );
        this.leftLeg.position.set(x - 2.5, -7, z);
        scene.add(this.leftLeg);

        this.rightLeg = new THREE.Mesh(
            new THREE.CylinderGeometry(2, 1.8, 14, 6),
            new THREE.MeshPhongMaterial({ color: 0x5a6a6a, shininess: 15 })
        );
        this.rightLeg.position.set(x + 2.5, -7, z);
        scene.add(this.rightLeg);
    }

    remove() {
        this.scene.remove(this.body);
        this.scene.remove(this.head);
        this.scene.remove(this.leftArm);
        this.scene.remove(this.rightArm);
        this.scene.remove(this.leftLeg);
        this.scene.remove(this.rightLeg);
    }
}

class Fish extends Entity {
    constructor(scene, x, y, z, size = 20) {
        super(scene, x, y, z, size, 0x4169e1);
        this.targetX = x;
        this.targetZ = z;
        this.speed = 100;
        this.fins = [];
        this.createFins();
    }

    createFins() {
        const dorsalFin = new THREE.Mesh(
            new THREE.ConeGeometry(this.size * 0.3, this.size * 0.8, 4),
            new THREE.MeshPhongMaterial({ color: 0x1e40af, shininess: 30 })
        );
        dorsalFin.position.set(0, this.size * 0.5, 0);
        dorsalFin.rotation.z = Math.PI;
        this.mesh.add(dorsalFin);
        this.fins.push(dorsalFin);

        const tailFin = new THREE.Mesh(
            new THREE.ConeGeometry(this.size * 0.4, this.size * 0.8, 4),
            new THREE.MeshPhongMaterial({ color: 0x1e40af, shininess: 30 })
        );
        tailFin.position.set(0, 0, this.size * 0.7);
        tailFin.rotation.x = Math.PI / 2;
        this.mesh.add(tailFin);
        this.fins.push(tailFin);
    }

    setTarget(x, z) {
        this.targetX = x;
        this.targetZ = z;
    }

    update(deltaTime) {
        const dx = this.targetX - this.mesh.position.x;
        const dz = this.targetZ - this.mesh.position.z;
        const distance = Math.sqrt(dx * dx + dz * dz);
        if (distance > 5) {
            this.vx = (dx / distance) * this.speed;
            this.vz = (dz / distance) * this.speed;
        } else {
            this.vx = 0;
            this.vz = 0;
        }
        super.update(deltaTime);
        this.fins.forEach((fin, i) => {
            fin.rotation.z += Math.sin(Date.now() * 0.01 + i) * 0.1;
        });
    }
}

class EnemyFish extends Entity {
    constructor(scene, x, y, z, size) {
        const colors = [0x00ced1, 0x20b2aa, 0x48d1cc, 0x40e0d0, 0x7fffd4];
        const color = colors[Math.floor(Math.random() * colors.length)];
        super(scene, x, y, z, size, color);
        this.speed = 60;
        this.fins = [];
        this.changeDirection();
        this.directionTimer = 0;
        this.createFins();
    }

    createFins() {
        const dorsalFin = new THREE.Mesh(
            new THREE.ConeGeometry(this.size * 0.3, this.size * 0.6, 4),
            new THREE.MeshPhongMaterial({ color: 0x006666, shininess: 30 })
        );
        dorsalFin.position.set(0, this.size * 0.5, 0);
        dorsalFin.rotation.z = Math.PI;
        this.mesh.add(dorsalFin);
        this.fins.push(dorsalFin);
    }

    changeDirection() {
        const angle = Math.random() * Math.PI * 2;
        this.vx = Math.cos(angle) * this.speed;
        this.vz = Math.sin(angle) * this.speed;
    }

    update(deltaTime) {
        this.directionTimer += deltaTime;
        if (this.directionTimer > 2) {
            this.changeDirection();
            this.directionTimer = 0;
        }
        super.update(deltaTime);
    }
}

class Amphibian extends Entity {
    constructor(scene, x, y, z, size = 22) {
        super(scene, x, y, z, size, 0x2e8b57);
        this.targetX = x;
        this.targetZ = z;
        this.speed = 90;
        this.legs = [];
        this.createLegs();
    }

    createLegs() {
        for (let i = 0; i < 4; i++) {
            const leg = new THREE.Mesh(
                new THREE.CylinderGeometry(this.size * 0.15, this.size * 0.1, this.size * 0.6, 6),
                new THREE.MeshPhongMaterial({ color: 0x1a5c3a, shininess: 20 })
            );
            const offsetX = (i % 2 === 0 ? -1 : 1) * this.size * 0.5;
            const offsetZ = (i < 2 ? -1 : 1) * this.size * 0.4;
            leg.position.set(offsetX, -this.size * 0.3, offsetZ);
            this.mesh.add(leg);
            this.legs.push(leg);
        }
    }

    setTarget(x, z) {
        this.targetX = x;
        this.targetZ = z;
    }

    update(deltaTime) {
        const dx = this.targetX - this.mesh.position.x;
        const dz = this.targetZ - this.mesh.position.z;
        const distance = Math.sqrt(dx * dx + dz * dz);
        if (distance > 5) {
            this.vx = (dx / distance) * this.speed;
            this.vz = (dz / distance) * this.speed;
        } else {
            this.vx = 0;
            this.vz = 0;
        }
        super.update(deltaTime);
    }
}

class EnemyReptile extends Entity {
    constructor(scene, x, y, z, size) {
        const colors = [0x8b0000, 0xb22222, 0xcd5c5c, 0xdc143c, 0xff4500];
        const color = colors[Math.floor(Math.random() * colors.length)];
        super(scene, x, y, z, size, color);
        this.speed = 55;
        this.legs = [];
        this.changeDirection();
        this.directionTimer = 0;
        this.createLegs();
    }

    createLegs() {
        for (let i = 0; i < 4; i++) {
            const leg = new THREE.Mesh(
                new THREE.BoxGeometry(this.size * 0.15, this.size * 0.5, this.size * 0.15),
                new THREE.MeshPhongMaterial({ color: 0x333333, shininess: 10 })
            );
            const offsetX = (i % 2 === 0 ? -1 : 1) * this.size * 0.4;
            const offsetZ = (i < 2 ? -1 : 1) * this.size * 0.4;
            leg.position.set(offsetX, -this.size * 0.3, offsetZ);
            this.mesh.add(leg);
            this.legs.push(leg);
        }
    }

    changeDirection() {
        const angle = Math.random() * Math.PI * 2;
        this.vx = Math.cos(angle) * this.speed;
        this.vz = Math.sin(angle) * this.speed;
    }

    update(deltaTime) {
        this.directionTimer += deltaTime;
        if (this.directionTimer > 2) {
            this.changeDirection();
            this.directionTimer = 0;
        }
        super.update(deltaTime);
    }
}

class Reptile extends Entity {
    constructor(scene, x, y, z, size = 28) {
        super(scene, x, y, z, size, 0x8b4513);
        this.targetX = x;
        this.targetZ = z;
        this.speed = 85;
        this.legs = [];
        this.tail = null;
        this.createLegs();
        this.createTail();
    }

    createLegs() {
        for (let i = 0; i < 4; i++) {
            const leg = new THREE.Mesh(
                new THREE.BoxGeometry(this.size * 0.2, this.size * 0.5, this.size * 0.2),
                new THREE.MeshPhongMaterial({ color: 0x5d3a1a, shininess: 10 })
            );
            const offsetX = (i % 2 === 0 ? -1 : 1) * this.size * 0.5;
            const offsetZ = (i < 2 ? -1 : 1) * this.size * 0.5;
            leg.position.set(offsetX, -this.size * 0.2, offsetZ);
            this.mesh.add(leg);
            this.legs.push(leg);
        }
    }

    createTail() {
        const tailGeo = new THREE.ConeGeometry(this.size * 0.2, this.size * 1.2, 8);
        const tailMat = new THREE.MeshPhongMaterial({ color: 0x6b4226, shininess: 20 });
        this.tail = new THREE.Mesh(tailGeo, tailMat);
        this.tail.position.set(0, 0, this.size * 0.8);
        this.tail.rotation.x = Math.PI / 2;
        this.mesh.add(this.tail);
    }

    setTarget(x, z) {
        this.targetX = x;
        this.targetZ = z;
    }

    update(deltaTime) {
        const dx = this.targetX - this.mesh.position.x;
        const dz = this.targetZ - this.mesh.position.z;
        const distance = Math.sqrt(dx * dx + dz * dz);
        if (distance > 5) {
            this.vx = (dx / distance) * this.speed;
            this.vz = (dz / distance) * this.speed;
        } else {
            this.vx = 0;
            this.vz = 0;
        }
        super.update(deltaTime);
        if (this.tail) {
            this.tail.rotation.z = Math.cos(Date.now() * 0.005) * 0.3;
        }
    }
}

class EnemyDino extends Entity {
    constructor(scene, x, y, z, size) {
        const colors = [0x4a3728, 0x5c4033, 0x6b4423, 0x7a5c3d];
        const color = colors[Math.floor(Math.random() * colors.length)];
        super(scene, x, y, z, size, color);
        this.speed = 50;
        this.changeDirection();
        this.directionTimer = 0;
    }

    changeDirection() {
        const angle = Math.random() * Math.PI * 2;
        this.vx = Math.cos(angle) * this.speed;
        this.vz = Math.sin(angle) * this.speed;
    }

    update(deltaTime) {
        this.directionTimer += deltaTime;
        if (this.directionTimer > 2) {
            this.changeDirection();
            this.directionTimer = 0;
        }
        super.update(deltaTime);
    }
}

class Mammal extends Entity {
    constructor(scene, x, y, z, size = 30) {
        super(scene, x, y, z, size, 0x8B4513);
        this.targetX = x;
        this.targetZ = z;
        this.speed = 95;
        this.legs = [];
        this.ears = [];
        this.head = null;
        this.neck = null;
        this.createBody();
        this.createHead();
        this.createLegs();
    }

    createBody() {
        const bodyGeo = new THREE.SphereGeometry(this.size * 0.6, 16, 12);
        bodyGeo.scale(1, 0.8, 1.3);
        const bodyMat = new THREE.MeshPhongMaterial({ color: 0x8B4513, shininess: 15 });
        const body = new THREE.Mesh(bodyGeo, bodyMat);
        body.position.set(0, this.size * 0.2, 0);
        this.mesh.add(body);

        this.neck = new THREE.Mesh(
            new THREE.CylinderGeometry(this.size * 0.15, this.size * 0.2, this.size * 0.5, 8),
            new THREE.MeshPhongMaterial({ color: 0x8B4513, shininess: 15 })
        );
        this.neck.position.set(0, this.size * 0.7, -this.size * 0.4);
        this.mesh.add(this.neck);
    }

    createHead() {
        const headGeo = new THREE.SphereGeometry(this.size * 0.35, 12, 12);
        const headMat = new THREE.MeshPhongMaterial({ color: 0x6B4423, shininess: 20 });
        this.head = new THREE.Mesh(headGeo, headMat);
        this.head.position.set(0, this.size * 1.0, -this.size * 0.5);
        this.mesh.add(this.head);

        for (let i = 0; i < 2; i++) {
            const ear = new THREE.Mesh(
                new THREE.ConeGeometry(this.size * 0.12, this.size * 0.35, 6),
                new THREE.MeshPhongMaterial({ color: 0x6B4423, shininess: 20 })
            );
            ear.position.set((i === 0 ? -1 : 1) * this.size * 0.25, this.size * 1.2, -this.size * 0.5);
            ear.rotation.z = (i === 0 ? 1 : -1) * 0.4;
            this.mesh.add(ear);
            this.ears.push(ear);
        }

        const snout = new THREE.Mesh(
            new THREE.CylinderGeometry(this.size * 0.1, this.size * 0.15, this.size * 0.25, 8),
            new THREE.MeshPhongMaterial({ color: 0x5a3a1a, shininess: 20 })
        );
        snout.rotation.x = Math.PI / 2;
        snout.position.set(0, this.size * 0.9, -this.size * 0.75);
        this.mesh.add(snout);
    }

    createLegs() {
        for (let i = 0; i < 4; i++) {
            const leg = new THREE.Mesh(
                new THREE.CylinderGeometry(this.size * 0.1, this.size * 0.08, this.size * 0.7, 8),
                new THREE.MeshPhongMaterial({ color: 0x5a3a1a, shininess: 15 })
            );
            const offsetX = (i % 2 === 0 ? -1 : 1) * this.size * 0.35;
            const offsetZ = (i < 2 ? -1 : 1) * this.size * 0.3;
            leg.position.set(offsetX, -this.size * 0.25, offsetZ);
            this.mesh.add(leg);
            this.legs.push(leg);
        }
    }

    setTarget(x, z) {
        this.targetX = x;
        this.targetZ = z;
    }

    update(deltaTime) {
        const dx = this.targetX - this.mesh.position.x;
        const dz = this.targetZ - this.mesh.position.z;
        const distance = Math.sqrt(dx * dx + dz * dz);
        if (distance > 5) {
            this.vx = (dx / distance) * this.speed;
            this.vz = (dz / distance) * this.speed;
        } else {
            this.vx = 0;
            this.vz = 0;
        }
        super.update(deltaTime);
    }
}

class EnemyBeast extends Entity {
    constructor(scene, x, y, z, size) {
        const colors = [0x4a4a4a, 0x5c4033, 0x6b4423, 0x3a3a3a, 0x2f2f2f];
        const color = colors[Math.floor(Math.random() * colors.length)];
        super(scene, x, y, z, size, color);
        this.speed = 45;
        this.legs = [];
        this.head = null;
        this.createLegs();
        this.createHead();
        this.changeDirection();
        this.directionTimer = 0;
    }

    createLegs() {
        for (let i = 0; i < 4; i++) {
            const leg = new THREE.Mesh(
                new THREE.CylinderGeometry(this.size * 0.08, this.size * 0.06, this.size * 0.5, 6),
                new THREE.MeshPhongMaterial({ color: 0x2a2a2a, shininess: 15 })
            );
            const offsetX = (i % 2 === 0 ? -1 : 1) * this.size * 0.3;
            const offsetZ = (i < 2 ? -1 : 1) * this.size * 0.25;
            leg.position.set(offsetX, -this.size * 0.2, offsetZ);
            this.mesh.add(leg);
            this.legs.push(leg);
        }
    }

    createHead() {
        const headGeo = new THREE.SphereGeometry(this.size * 0.3, 10, 10);
        const headMat = new THREE.MeshPhongMaterial({ color: 0x3a3a3a, shininess: 20 });
        this.head = new THREE.Mesh(headGeo, headMat);
        this.head.position.set(0, this.size * 0.15, -this.size * 0.4);
        this.mesh.add(this.head);

        const snout = new THREE.Mesh(
            new THREE.CylinderGeometry(this.size * 0.08, this.size * 0.12, this.size * 0.2, 6),
            new THREE.MeshPhongMaterial({ color: 0x2a2a2a, shininess: 20 })
        );
        snout.rotation.x = Math.PI / 2;
        snout.position.set(0, this.size * 0.1, -this.size * 0.6);
        this.mesh.add(snout);

        for (let i = 0; i < 2; i++) {
            const eye = new THREE.Mesh(
                new THREE.SphereGeometry(this.size * 0.06, 6, 6),
                new THREE.MeshPhongMaterial({ color: 0xff0000, shininess: 60, emissive: 0x330000 })
            );
            eye.position.set((i === 0 ? -1 : 1) * this.size * 0.2, this.size * 0.2, -this.size * 0.5);
            this.mesh.add(eye);
        }
    }

    changeDirection() {
        const angle = Math.random() * Math.PI * 2;
        this.vx = Math.cos(angle) * this.speed;
        this.vz = Math.sin(angle) * this.speed;
    }

    update(deltaTime) {
        this.directionTimer += deltaTime;
        if (this.directionTimer > 2) {
            this.changeDirection();
            this.directionTimer = 0;
        }
        super.update(deltaTime);
    }
}

class Primate extends Entity {
    constructor(scene, x, y, z, size = 25) {
        super(scene, x, y, z, size, 0x4a3728);
        this.targetX = x;
        this.targetZ = z;
        this.speed = 90;
        this.arms = [];
        this.legs = [];
        this.head = null;
        this.createBody();
        this.createHead();
        this.createLimbs();
    }

    createBody() {
        const bodyGeo = new THREE.SphereGeometry(this.size * 0.5, 16, 12);
        bodyGeo.scale(1, 0.9, 0.8);
        const bodyMat = new THREE.MeshPhongMaterial({ color: 0x4a3728, shininess: 15 });
        const body = new THREE.Mesh(bodyGeo, bodyMat);
        body.position.set(0, this.size * 0.1, 0);
        this.mesh.add(body);
    }

    createHead() {
        const headGeo = new THREE.SphereGeometry(this.size * 0.3, 12, 12);
        const headMat = new THREE.MeshPhongMaterial({ color: 0x5c4033, shininess: 20 });
        this.head = new THREE.Mesh(headGeo, headMat);
        this.head.position.set(0, this.size * 0.6, -this.size * 0.25);
        this.mesh.add(this.head);

        const faceGeo = new THREE.SphereGeometry(this.size * 0.18, 8, 8);
        const faceMat = new THREE.MeshPhongMaterial({ color: 0xd2b48c, shininess: 25 });
        const face = new THREE.Mesh(faceGeo, faceMat);
        face.position.set(0, this.size * 0.55, -this.size * 0.4);
        this.mesh.add(face);

        for (let i = 0; i < 2; i++) {
            const ear = new THREE.Mesh(
                new THREE.SphereGeometry(this.size * 0.08, 6, 6),
                new THREE.MeshPhongMaterial({ color: 0xd2b48c, shininess: 20 })
            );
            ear.position.set((i === 0 ? -1 : 1) * this.size * 0.25, this.size * 0.65, -this.size * 0.25);
            this.mesh.add(ear);
        }
    }

    createLimbs() {
        for (let i = 0; i < 2; i++) {
            const arm = new THREE.Mesh(
                new THREE.CylinderGeometry(this.size * 0.08, this.size * 0.1, this.size * 0.9, 6),
                new THREE.MeshPhongMaterial({ color: 0x4a3728, shininess: 15 })
            );
            arm.position.set((i === 0 ? -1 : 1) * this.size * 0.55, -this.size * 0.1, -this.size * 0.15);
            arm.rotation.z = Math.PI / 5 * (i === 0 ? -1 : 1);
            this.mesh.add(arm);
            this.arms.push(arm);

            const hand = new THREE.Mesh(
                new THREE.SphereGeometry(this.size * 0.1, 6, 6),
                new THREE.MeshPhongMaterial({ color: 0xd2b48c, shininess: 20 })
            );
            hand.position.set((i === 0 ? -1 : 1) * this.size * 0.7, -this.size * 0.45, -this.size * 0.15);
            this.mesh.add(hand);
        }
        for (let i = 0; i < 2; i++) {
            const leg = new THREE.Mesh(
                new THREE.CylinderGeometry(this.size * 0.09, this.size * 0.07, this.size * 0.55, 6),
                new THREE.MeshPhongMaterial({ color: 0x3a2a1a, shininess: 15 })
            );
            leg.position.set((i === 0 ? -1 : 1) * this.size * 0.25, -this.size * 0.45, 0);
            this.mesh.add(leg);
            this.legs.push(leg);

            const foot = new THREE.Mesh(
                new THREE.BoxGeometry(this.size * 0.15, this.size * 0.08, this.size * 0.2),
                new THREE.MeshPhongMaterial({ color: 0xd2b48c, shininess: 20 })
            );
            foot.position.set((i === 0 ? -1 : 1) * this.size * 0.25, -this.size * 0.75, this.size * 0.05);
            this.mesh.add(foot);
        }
    }

    setTarget(x, z) {
        this.targetX = x;
        this.targetZ = z;
    }

    update(deltaTime) {
        const dx = this.targetX - this.mesh.position.x;
        const dz = this.targetZ - this.mesh.position.z;
        const distance = Math.sqrt(dx * dx + dz * dz);
        if (distance > 5) {
            this.vx = (dx / distance) * this.speed;
            this.vz = (dz / distance) * this.speed;
        } else {
            this.vx = 0;
            this.vz = 0;
        }
        super.update(deltaTime);
    }
}

class EnemyPrimate extends Entity {
    constructor(scene, x, y, z, size) {
        const colors = [0x654321, 0x5c4033, 0x4a3728, 0x6b5344];
        const color = colors[Math.floor(Math.random() * colors.length)];
        super(scene, x, y, z, size, color);
        this.speed = 50;
        this.changeDirection();
        this.directionTimer = 0;
    }

    changeDirection() {
        const angle = Math.random() * Math.PI * 2;
        this.vx = Math.cos(angle) * this.speed;
        this.vz = Math.sin(angle) * this.speed;
    }

    update(deltaTime) {
        this.directionTimer += deltaTime;
        if (this.directionTimer > 2) {
            this.changeDirection();
            this.directionTimer = 0;
        }
        super.update(deltaTime);
    }
}