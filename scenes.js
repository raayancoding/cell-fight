class Scene {
    constructor(game) {
        this.game = game;
    }

    update(deltaTime) { }
    render() { }
    handleInput(event) { }
}
class IntroScene extends Scene {
    constructor(game) {
        super(game);
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x1a1a2e); // Dark space
        this.camera = new THREE.OrthographicCamera(-350, 350, 550, -550, 1, 1500);
        this.camera.position.set(0, 100, 200);
        this.camera.lookAt(0, 0, 0);
        this.renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('gameCanvas') });
        this.renderer.setSize(700, 1100);
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

        // Lighting
        const ambientLight = new THREE.AmbientLight(0x606060, 0.5);
        this.scene.add(ambientLight);
        const directionalLight = new THREE.DirectionalLight(0xffffff, 1.0);
        directionalLight.position.set(200, 150, 100);
        directionalLight.castShadow = true;
        directionalLight.shadow.mapSize.width = 2048;
        directionalLight.shadow.mapSize.height = 2048;
        directionalLight.shadow.camera.left = -500;
        directionalLight.shadow.camera.right = 500;
        directionalLight.shadow.camera.top = 500;
        directionalLight.shadow.camera.bottom = -500;
        this.scene.add(directionalLight);

        // Create realistic Earth
        const earthGeo = new THREE.SphereGeometry(200, 64, 64);

        // Create canvas texture for Earth
        const canvas = document.createElement('canvas');
        canvas.width = 512;
        canvas.height = 256;
        const ctx = canvas.getContext('2d');

        // Ocean blue background
        ctx.fillStyle = '#1a4d7a';
        ctx.fillRect(0, 0, 512, 256);

        // Add continents (green/brown patches)
        ctx.fillStyle = '#2d5016';
        // North America
        ctx.fillRect(50, 80, 80, 50);
        // South America
        ctx.fillRect(80, 130, 40, 50);
        // Africa
        ctx.fillRect(200, 100, 70, 80);
        // Eurasia
        ctx.fillRect(220, 40, 150, 70);
        // Australia
        ctx.fillRect(280, 150, 40, 40);

        const texture = new THREE.CanvasTexture(canvas);
        const earthMat = new THREE.MeshPhongMaterial({
            map: texture,
            shininess: 15,
            emissive: 0x0a2540
        });

        this.earth = new THREE.Mesh(earthGeo, earthMat);
        this.earth.position.set(0, -180, 0);
        this.earth.rotation.z = 0.3;
        this.earth.castShadow = true;
        this.earth.receiveShadow = true;
        this.scene.add(this.earth);

        // Meteorite - rocky asteroid appearance
        const meteoriteGroup = new THREE.Group();
        const metroidGeo = new THREE.IcosahedronGeometry(35, 4);
        const metroidMat = new THREE.MeshPhongMaterial({
            color: 0x5a4a3a,
            shininess: 40
        });
        const mainBody = new THREE.Mesh(metroidGeo, metroidMat);
        mainBody.castShadow = true;
        mainBody.receiveShadow = true;
        meteoriteGroup.add(mainBody);

        // Add jagged spikes to meteorite
        for (let i = 0; i < 8; i++) {
            const spikeGeo = new THREE.ConeGeometry(8, 20, 6);
            const spikeMat = new THREE.MeshPhongMaterial({
                color: 0x4a3a2a,
                shininess: 30
            });
            const spike = new THREE.Mesh(spikeGeo, spikeMat);

            const angle = (i / 8) * Math.PI * 2;
            const distance = 45;
            spike.position.set(
                Math.cos(angle) * distance,
                Math.sin(angle) * distance * 0.5,
                Math.sin(angle * 0.7) * distance
            );
            spike.rotation.z = angle;
            spike.castShadow = true;
            meteoriteGroup.add(spike);
        }

        this.metroid = meteoriteGroup;
        this.metroid.position.set(0, 450, 80);
        this.metroid.velocity = new THREE.Vector3(0, -80, -12);  // Slowed down from -150, -25
        this.metroid.angularVelocity = [Math.random() * 4 - 2, Math.random() * 4 - 2, Math.random() * 4 - 2];
        this.scene.add(this.metroid);

        // Add impact crater when broken
        this.particles = [];
        this.broken = false;
        this.impactTime = 0;
        this.narrativeTime = 0;
    }

    init() {
        // No init for intro
    }

    update(deltaTime) {
        this.narrativeTime += deltaTime;

        // Show narrative text with proper timing
        const narrativeEl = document.getElementById('narrative');
        let narrativeHTML = '';
        let shouldShow = true;

        if (this.narrativeTime < 2) {
            narrativeHTML = '<div class="narrative-year">Year 4.5 Billion BCE</div><div style="margin-top: 8px;"><span class="narrative-meteor">A meteor</span> hurtles through the void...</div>';
        } else if (this.narrativeTime < 4.5) {
            narrativeHTML = '<div class="narrative-earth">The ancient<br/>planet Earth</div><div style="margin-top: 8px; color: #aaa;">...holds no life yet.</div>';
        } else if (this.narrativeTime < 7) {
            narrativeHTML = '<div class="narrative-collision">But this collision</div><div style="margin-top: 8px; color: #ffeeaa;">will change<br/>everything...</div>';
        } else if (this.narrativeTime < 8.5) {
            narrativeHTML = '<div class="narrative-collision" style="font-size: 20px;">⚡ IMPACT ⚡</div>';
        } else if (this.narrativeTime < 10) {
            narrativeHTML = '<div class="narrative-life">✦ LIFE BEGINS ✦</div>';
        } else {
            shouldShow = false;
        }

        if (shouldShow) {
            narrativeEl.innerHTML = narrativeHTML;
            narrativeEl.classList.add('show');
        } else {
            narrativeEl.classList.remove('show');
        }

        if (!this.broken) {
            // Move meteorite
            this.metroid.position.add(this.metroid.velocity.clone().multiplyScalar(deltaTime));

            // Rotate meteorite as a group
            this.metroid.rotation.x += (this.metroid.angularVelocity[0] || 0) * deltaTime;
            this.metroid.rotation.y += (this.metroid.angularVelocity[1] || 0) * deltaTime;
            this.metroid.rotation.z += (this.metroid.angularVelocity[2] || 0) * deltaTime;

            // Check impact - adjusted for slower speed
            const distToEarth = Math.sqrt(
                Math.pow(this.metroid.position.x - this.earth.position.x, 2) +
                Math.pow(this.metroid.position.y - this.earth.position.y, 2) +
                Math.pow(this.metroid.position.z - this.earth.position.z, 2)
            );

            if (distToEarth < 240) {
                // Impact!
                this.scene.remove(this.metroid);
                this.broken = true;
                this.impactTime = 0;
                this.createExplosion();
            }
        } else {
            // Animate particles after impact
            this.impactTime += deltaTime;
            this.particles.forEach((p, i) => {
                p.mesh.position.add(p.velocity.clone().multiplyScalar(deltaTime));
                p.velocity.y -= 50 * deltaTime;  // Gravity
                p.mesh.rotation.x += p.spin[0] * deltaTime;
                p.mesh.rotation.y += p.spin[1] * deltaTime;
                p.mesh.rotation.z += p.spin[2] * deltaTime;

                // Fade out
                p.mesh.material.opacity = Math.max(0, 1 - this.impactTime / 2.5);
            });

            if (this.impactTime > 3) {
                narrativeEl.classList.remove('show');
                setTimeout(() => {
                    this.game.changeScene(new BacteriaScene(this.game));
                }, 500);
            }
        }
    }

    createExplosion() {
        // Create debris particles
        const particleCount = 40;
        for (let i = 0; i < particleCount; i++) {
            const angle = (i / particleCount) * Math.PI * 2;
            const speedFactor = 0.5 + Math.random();

            const pGeo = new THREE.BoxGeometry(
                Math.random() * 15 + 5,
                Math.random() * 15 + 5,
                Math.random() * 15 + 5
            );
            const pMat = new THREE.MeshPhongMaterial({
                color: 0x444444 + Math.floor(Math.random() * 0x222222),
                transparent: true,
                opacity: 1
            });
            const particle = new THREE.Mesh(pGeo, pMat);
            particle.position.copy(this.metroid.position);
            particle.castShadow = true;

            const spreadRadius = 80 + Math.random() * 40;
            const velocity = new THREE.Vector3(
                Math.cos(angle * 1.5) * spreadRadius * speedFactor,
                Math.random() * 200 + 100,
                Math.sin(angle * 1.5) * spreadRadius * speedFactor
            );

            this.scene.add(particle);
            this.particles.push({
                mesh: particle,
                velocity: velocity,
                spin: [Math.random() * 6 - 3, Math.random() * 6 - 3, Math.random() * 6 - 3]
            });
        }

        // Add bright flash particles (dust explosion)
        for (let i = 0; i < 20; i++) {
            const pGeo = new THREE.SphereGeometry(Math.random() * 10 + 5, 8, 8);
            const pMat = new THREE.MeshPhongMaterial({
                color: 0xffaa44,
                transparent: true,
                opacity: 0.8,
                emissive: 0xff8800
            });
            const particle = new THREE.Mesh(pGeo, pMat);
            particle.position.copy(this.metroid.position);

            const velocity = new THREE.Vector3(
                (Math.random() - 0.5) * 200,
                Math.random() * 150 + 50,
                (Math.random() - 0.5) * 200
            );

            this.scene.add(particle);
            this.particles.push({
                mesh: particle,
                velocity: velocity,
                spin: [Math.random() * 8 - 4, Math.random() * 8 - 4, Math.random() * 8 - 4]
            });
        }
    }

    render() {
        this.renderer.render(this.scene, this.camera);
    }

    handleInput(e) {
        // No input in intro
    }

    restart() {
        // Clean up particles
        this.particles.forEach(p => this.scene.remove(p.mesh));
        this.particles = [];

        // Restart intro scene
        this.broken = false;
        this.impactTime = 0;
        this.narrativeTime = 0;

        // Recreate rocky meteorite
        const meteoriteGroup = new THREE.Group();
        const metroidGeo = new THREE.IcosahedronGeometry(35, 4);
        const metroidMat = new THREE.MeshPhongMaterial({
            color: 0x5a4a3a,
            shininess: 40,
            roughness: 0.8
        });
        const mainBody = new THREE.Mesh(metroidGeo, metroidMat);
        mainBody.castShadow = true;
        mainBody.receiveShadow = true;
        meteoriteGroup.add(mainBody);

        // Add jagged spikes to meteorite
        for (let i = 0; i < 8; i++) {
            const spikeGeo = new THREE.ConeGeometry(8, 20, 6);
            const spikeMat = new THREE.MeshPhongMaterial({
                color: 0x4a3a2a,
                shininess: 30
            });
            const spike = new THREE.Mesh(spikeGeo, spikeMat);

            const angle = (i / 8) * Math.PI * 2;
            const distance = 45;
            spike.position.set(
                Math.cos(angle) * distance,
                Math.sin(angle) * distance * 0.5,
                Math.sin(angle * 0.7) * distance
            );
            spike.rotation.z = angle;
            spike.castShadow = true;
            meteoriteGroup.add(spike);
        }

        this.metroid = meteoriteGroup;
        this.metroid.position.set(0, 450, 80);
        this.metroid.velocity = new THREE.Vector3(0, -80, -12);  // Slowed down
        this.metroid.angularVelocity = [Math.random() * 4 - 2, Math.random() * 4 - 2, Math.random() * 4 - 2];
        this.scene.add(this.metroid);
    }
}
class BacteriaScene extends Scene {
    constructor(game) {
        super(game);
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x87CEEB); // Sky blue
        this.camera = new THREE.OrthographicCamera(-350, 350, 550, -550, 1, 1000);
        this.camera.position.set(0, 400, 0);
        this.camera.lookAt(0, 0, 0);
        this.renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('gameCanvas') });
        this.renderer.setSize(700, 1100);
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

        // Lighting
        const ambientLight = new THREE.AmbientLight(0x404040, 0.6);
        this.scene.add(ambientLight);
        const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
        directionalLight.position.set(100, 100, 50);
        directionalLight.castShadow = true;
        directionalLight.shadow.mapSize.width = 2048;
        directionalLight.shadow.mapSize.height = 2048;
        this.scene.add(directionalLight);

        // Ground plane
        const planeGeometry = new THREE.PlaneGeometry(700, 1100);
        const planeMaterial = new THREE.MeshPhongMaterial({ color: 0x0000FF, shininess: 30 });
        this.plane = new THREE.Mesh(planeGeometry, planeMaterial);
        this.plane.rotation.x = -Math.PI / 2;
        this.plane.receiveShadow = true;
        this.scene.add(this.plane);

        // Raycaster for mouse input
        this.raycaster = new THREE.Raycaster();
        this.mouse = new THREE.Vector2();

        this.player = new Player(this.scene, 0, 0, 0);
        this.foods = [];
        this.enemies = [];
        this.init();
    }

    init() {
        // Clear existing
        this.foods.forEach(f => f.remove());
        this.enemies.forEach(e => e.remove());
        this.foods = [];
        this.enemies = [];
        for (let i = 0; i < 50; i++) {
            const x = (Math.random() - 0.5) * 700;
            const z = (Math.random() - 0.5) * 1100;
            this.foods.push(new Food(this.scene, x, 0, z));
        }
        for (let i = 0; i < 10; i++) {
            const size = Math.random() * 10 + 15;  // 15-25 - some smaller, some larger than player (20)
            const x = (Math.random() - 0.5) * 700;
            const z = (Math.random() - 0.5) * 1100;
            this.enemies.push(new EnemyBacteria(this.scene, x, 0, z, size));
        }
    }

    update(deltaTime) {
        this.player.update(deltaTime);
        this.enemies.forEach(enemy => enemy.update(deltaTime));

        // Check collisions with food
        this.foods = this.foods.filter(food => {
            if (this.player.collidesWith(food)) {
                food.remove();
                this.player.size += 0.3;
                this.game.state.score += 1;
                this.game.state.eats += 1;
                this.checkEvolution();
                return false;
            }
            return true;
        });

        // Check collisions with enemies
        this.enemies.forEach((enemy, index) => {
            if (this.player.collidesWith(enemy)) {
                if (this.player.size > enemy.size) {
                    // Eat enemy
                    enemy.remove();
                    this.player.size += enemy.size * 0.05;
                    this.game.state.score += 2;
                    this.game.state.eats += 1;
                    this.enemies.splice(index, 1);
                    this.checkEvolution();
                } else {
                    // Die
                    this.game.gameOver();
                }
            }
        });

        // Spawn new
        if (this.foods.length < 30) {
            const x = (Math.random() - 0.5) * 700;
            const z = (Math.random() - 0.5) * 1100;
            this.foods.push(new Food(this.scene, x, 0, z));
        }
        if (this.enemies.length < 8) {
            const size = Math.random() * 10 + 15;  // 15-25 - some smaller, some larger than player
            const x = (Math.random() - 0.5) * 700;
            const z = (Math.random() - 0.5) * 1100;
            this.enemies.push(new EnemyBacteria(this.scene, x, 0, z, size));
        }
    }

    render() {
        this.renderer.render(this.scene, this.camera);
    }

    handleInput(e) {
        const rect = this.renderer.domElement.getBoundingClientRect();
        this.mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        this.mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        this.raycaster.setFromCamera(this.mouse, this.camera);
        const intersects = this.raycaster.intersectObject(this.plane);
        if (intersects.length > 0) {
            const point = intersects[0].point;
            this.player.setTarget(point.x, point.z);
        }
    }

    checkEvolution() {
        if (this.game.state.eats >= 20) {
            this.game.state.level += 1;
            this.game.state.eats = 0;
            setTimeout(() => {
                const scene = new EvolutionScene(this.game);
                scene.player.size = 25;
                this.game.changeScene(scene);
            }, 1500);
        }
    }

    restart() {
        this.player.size = 15;
        this.init();
    }
}

class EvolutionScene extends Scene {
    constructor(game) {
        super(game);
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x228B22);
        this.camera = new THREE.OrthographicCamera(-350, 350, 550, -550, 1, 1000);
        this.camera.position.set(0, 400, 0);
        this.camera.lookAt(0, 0, 0);
        this.renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('gameCanvas') });
        this.renderer.setSize(700, 1100);
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

        const ambientLight = new THREE.AmbientLight(0x404040, 0.6);
        this.scene.add(ambientLight);
        const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
        directionalLight.position.set(100, 100, 50);
        directionalLight.castShadow = true;
        directionalLight.shadow.mapSize.width = 2048;
        directionalLight.shadow.mapSize.height = 2048;
        this.scene.add(directionalLight);

        const planeGeometry = new THREE.PlaneGeometry(700, 1100);
        const planeMaterial = new THREE.MeshPhongMaterial({ color: 0x228B22, shininess: 10 });
        const plane = new THREE.Mesh(planeGeometry, planeMaterial);
        plane.rotation.x = -Math.PI / 2;
        plane.receiveShadow = true;
        this.scene.add(plane);

        this.raycaster = new THREE.Raycaster();
        this.mouse = new THREE.Vector2();

        this.player = new EvolvedCreature(this.scene, 0, 0, 0);
        this.enemies = [];
        this.trees = [];
        for (let i = 0; i < 10; i++) {
            const x = (Math.random() - 0.5) * 600;
            const z = (Math.random() - 0.5) * 1000;
            this.trees.push(new Tree(this.scene, x, 0, z));
        }
        this.plants = [];
        for (let i = 0; i < 15; i++) {
            const x = (Math.random() - 0.5) * 600;
            const z = (Math.random() - 0.5) * 1000;
            this.plants.push(new Plant(this.scene, x, 0, z));
        }
        this.init();
    }

    init() {
        this.enemies.forEach(e => e.remove());
        this.enemies = [];
        for (let i = 0; i < 8; i++) {
            const size = Math.random() * 30 + 30;  // 30-60 instead of 40-100
            const health = Math.random() * 3 + 2;
            const x = (Math.random() - 0.5) * 700;
            const z = (Math.random() - 0.5) * 1100;
            this.enemies.push(new Enemy(this.scene, x, 0, z, size, health));
        }
    }

    update(deltaTime) {
        this.player.update(deltaTime);
        this.enemies.forEach(enemy => enemy.update(deltaTime));

        this.enemies.forEach((enemy, index) => {
            if (this.player.collidesWith(enemy)) {
                enemy.remove();
                this.player.size += 5;
                this.game.state.score += 3;
                this.game.state.eats += 1;
                this.enemies.splice(index, 1);
                this.checkBrainEvolution();
            }
        });

        if (this.enemies.length < 6) {
            const size = Math.random() * 30 + 30;  // 30-60 instead of 40-100
            const health = Math.random() * 3 + 2;
            const x = (Math.random() - 0.5) * 700;
            const z = (Math.random() - 0.5) * 1100;
            this.enemies.push(new Enemy(this.scene, x, 0, z, size, health));
        }
    }

    render() {
        this.renderer.render(this.scene, this.camera);
    }

    handleInput(e) {
        const rect = this.renderer.domElement.getBoundingClientRect();
        this.mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        this.mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
        const target = new THREE.Vector3();
        this.raycaster.setFromCamera(this.mouse, this.camera);
        this.raycaster.ray.intersectPlane(plane, target);
        this.player.setTarget(target.x, target.z);
    }

    checkBrainEvolution() {
        if (this.game.state.eats >= 30) {
            this.game.state.level += 1;
            this.game.state.eats = 0;
            const scene = new FishScene(this.game);
            scene.player.size = 20;
            this.game.changeScene(scene);
        }
    }

    restart() {
        this.game.state.score = 0;
        this.game.state.level = 1;
        this.game.state.eats = 0;
        this.init();
    }
}

class FishScene extends Scene {
    constructor(game) {
        super(game);
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x006994);
        this.camera = new THREE.OrthographicCamera(-350, 350, 550, -550, 1, 1000);
        this.camera.position.set(0, 400, 0);
        this.camera.lookAt(0, 0, 0);
        this.renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('gameCanvas') });
        this.renderer.setSize(700, 1100);
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

        const ambientLight = new THREE.AmbientLight(0x404040, 0.6);
        this.scene.add(ambientLight);
        const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
        directionalLight.position.set(100, 100, 50);
        directionalLight.castShadow = true;
        directionalLight.shadow.mapSize.width = 2048;
        directionalLight.shadow.mapSize.height = 2048;
        this.scene.add(directionalLight);

        const planeGeometry = new THREE.PlaneGeometry(700, 1100);
        const planeMaterial = new THREE.MeshPhongMaterial({ color: 0x1a5f7a, shininess: 30 });
        const plane = new THREE.Mesh(planeGeometry, planeMaterial);
        plane.rotation.x = -Math.PI / 2;
        plane.receiveShadow = true;
        this.scene.add(plane);

        this.raycaster = new THREE.Raycaster();
        this.mouse = new THREE.Vector2();

        this.player = new Fish(this.scene, 0, 0, 0);
        this.enemies = [];
        this.foods = [];
        this.init();
    }

    init() {
        this.enemies.forEach(e => e.remove());
        this.enemies = [];
        for (let i = 0; i < 8; i++) {
            const size = Math.random() * 10 + 15;
            const x = (Math.random() - 0.5) * 700;
            const z = (Math.random() - 0.5) * 1100;
            this.enemies.push(new EnemyFish(this.scene, x, 0, z, size));
        }
        for (let i = 0; i < 30; i++) {
            const x = (Math.random() - 0.5) * 700;
            const z = (Math.random() - 0.5) * 1100;
            this.foods.push(new Food(this.scene, x, 0, z));
        }
    }

    update(deltaTime) {
        this.player.update(deltaTime);
        this.enemies.forEach(enemy => enemy.update(deltaTime));

        this.foods = this.foods.filter(food => {
            if (this.player.collidesWith(food)) {
                food.remove();
                this.player.size += 0.5;
                this.game.state.score += 1;
                this.game.state.eats += 1;
                this.checkEvolution();
                return false;
            }
            return true;
        });

        this.enemies.forEach((enemy, index) => {
            if (this.player.collidesWith(enemy)) {
                if (this.player.size > enemy.size) {
                    enemy.remove();
                    this.player.size += enemy.size * 0.1;
                    this.game.state.score += 3;
                    this.game.state.eats += 1;
                    this.enemies.splice(index, 1);
                    this.checkEvolution();
                } else {
                    this.game.gameOver();
                }
            }
        });

        if (this.foods.length < 20) {
            const x = (Math.random() - 0.5) * 700;
            const z = (Math.random() - 0.5) * 1100;
            this.foods.push(new Food(this.scene, x, 0, z));
        }
        if (this.enemies.length < 6) {
            const size = Math.random() * 10 + 15;
            const x = (Math.random() - 0.5) * 700;
            const z = (Math.random() - 0.5) * 1100;
            this.enemies.push(new EnemyFish(this.scene, x, 0, z, size));
        }
    }

    render() {
        this.renderer.render(this.scene, this.camera);
    }

    handleInput(e) {
        const rect = this.renderer.domElement.getBoundingClientRect();
        this.mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        this.mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
        const target = new THREE.Vector3();
        this.raycaster.setFromCamera(this.mouse, this.camera);
        this.raycaster.ray.intersectPlane(plane, target);
        this.player.setTarget(target.x, target.z);
    }

    checkEvolution() {
        if (this.game.state.eats >= 25) {
            this.game.state.level += 1;
            this.game.state.eats = 0;
            setTimeout(() => {
                const scene = new AmphibianScene(this.game);
                scene.player.size = 22;
                this.game.changeScene(scene);
            }, 1500);
        }
    }
}

class AmphibianScene extends Scene {
    constructor(game) {
        super(game);
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x2e8b57);
        this.camera = new THREE.OrthographicCamera(-350, 350, 550, -550, 1, 1000);
        this.camera.position.set(0, 400, 0);
        this.camera.lookAt(0, 0, 0);
        this.renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('gameCanvas') });
        this.renderer.setSize(700, 1100);
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

        const ambientLight = new THREE.AmbientLight(0x404040, 0.6);
        this.scene.add(ambientLight);
        const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
        directionalLight.position.set(100, 100, 50);
        directionalLight.castShadow = true;
        directionalLight.shadow.mapSize.width = 2048;
        directionalLight.shadowMapSize.height = 2048;
        this.scene.add(directionalLight);

        const planeGeometry = new THREE.PlaneGeometry(700, 1100);
        const planeMaterial = new THREE.MeshPhongMaterial({ color: 0x228B22, shininess: 10 });
        const plane = new THREE.Mesh(planeGeometry, planeMaterial);
        plane.rotation.x = -Math.PI / 2;
        plane.receiveShadow = true;
        this.scene.add(plane);

        this.trees = [];
        for (let i = 0; i < 8; i++) {
            const x = (Math.random() - 0.5) * 600;
            const z = (Math.random() - 0.5) * 1000;
            this.trees.push(new Tree(this.scene, x, 0, z));
        }

        this.raycaster = new THREE.Raycaster();
        this.mouse = new THREE.Vector2();

        this.player = new Amphibian(this.scene, 0, 0, 0);
        this.enemies = [];
        this.init();
    }

    init() {
        this.enemies.forEach(e => e.remove());
        this.enemies = [];
        for (let i = 0; i < 6; i++) {
            const size = Math.random() * 15 + 20;
            const x = (Math.random() - 0.5) * 700;
            const z = (Math.random() - 0.5) * 1100;
            this.enemies.push(new EnemyReptile(this.scene, x, 0, z, size));
        }
    }

    update(deltaTime) {
        this.player.update(deltaTime);
        this.enemies.forEach(enemy => enemy.update(deltaTime));

        this.enemies.forEach((enemy, index) => {
            if (this.player.collidesWith(enemy)) {
                if (this.player.size > enemy.size) {
                    enemy.remove();
                    this.player.size += enemy.size * 0.1;
                    this.game.state.score += 3;
                    this.game.state.eats += 1;
                    this.enemies.splice(index, 1);
                    this.checkEvolution();
                } else {
                    this.game.gameOver();
                }
            }
        });

        if (this.enemies.length < 5) {
            const size = Math.random() * 15 + 20;
            const x = (Math.random() - 0.5) * 700;
            const z = (Math.random() - 0.5) * 1100;
            this.enemies.push(new EnemyReptile(this.scene, x, 0, z, size));
        }
    }

    render() {
        this.renderer.render(this.scene, this.camera);
    }

    handleInput(e) {
        const rect = this.renderer.domElement.getBoundingClientRect();
        this.mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        this.mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
        const target = new THREE.Vector3();
        this.raycaster.setFromCamera(this.mouse, this.camera);
        this.raycaster.ray.intersectPlane(plane, target);
        this.player.setTarget(target.x, target.z);
    }

    checkEvolution() {
        if (this.game.state.eats >= 25) {
            this.game.state.level += 1;
            this.game.state.eats = 0;
            setTimeout(() => {
                const scene = new ReptileScene(this.game);
                scene.player.size = 28;
                this.game.changeScene(scene);
            }, 1500);
        }
    }
}

class ReptileScene extends Scene {
    constructor(game) {
        super(game);
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x8b4513);
        this.camera = new THREE.OrthographicCamera(-350, 350, 550, -550, 1, 1000);
        this.camera.position.set(0, 400, 0);
        this.camera.lookAt(0, 0, 0);
        this.renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('gameCanvas') });
        this.renderer.setSize(700, 1100);
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

        const ambientLight = new THREE.AmbientLight(0x404040, 0.6);
        this.scene.add(ambientLight);
        const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
        directionalLight.position.set(100, 100, 50);
        directionalLight.castShadow = true;
        directionalLight.shadowMapSize.width = 2048;
        directionalLight.shadowMapSize.height = 2048;
        this.scene.add(directionalLight);

        const planeGeometry = new THREE.PlaneGeometry(700, 1100);
        const planeMaterial = new THREE.MeshPhongMaterial({ color: 0x654321, shininess: 10 });
        const plane = new THREE.Mesh(planeGeometry, planeMaterial);
        plane.rotation.x = -Math.PI / 2;
        plane.receiveShadow = true;
        this.scene.add(plane);

        this.trees = [];
        for (let i = 0; i < 10; i++) {
            const x = (Math.random() - 0.5) * 600;
            const z = (Math.random() - 0.5) * 1000;
            this.trees.push(new Tree(this.scene, x, 0, z));
        }

        this.raycaster = new THREE.Raycaster();
        this.mouse = new THREE.Vector2();

        this.player = new Reptile(this.scene, 0, 0, 0);
        this.enemies = [];
        this.init();
    }

    init() {
        this.enemies.forEach(e => e.remove());
        this.enemies = [];
        for (let i = 0; i < 6; i++) {
            const size = Math.random() * 20 + 25;
            const x = (Math.random() - 0.5) * 700;
            const z = (Math.random() - 0.5) * 1100;
            this.enemies.push(new EnemyDino(this.scene, x, 0, z, size));
        }
    }

    update(deltaTime) {
        this.player.update(deltaTime);
        this.enemies.forEach(enemy => enemy.update(deltaTime));

        this.enemies.forEach((enemy, index) => {
            if (this.player.collidesWith(enemy)) {
                if (this.player.size > enemy.size) {
                    enemy.remove();
                    this.player.size += enemy.size * 0.1;
                    this.game.state.score += 3;
                    this.game.state.eats += 1;
                    this.enemies.splice(index, 1);
                    this.checkEvolution();
                } else {
                    this.game.gameOver();
                }
            }
        });

        if (this.enemies.length < 5) {
            const size = Math.random() * 20 + 25;
            const x = (Math.random() - 0.5) * 700;
            const z = (Math.random() - 0.5) * 1100;
            this.enemies.push(new EnemyDino(this.scene, x, 0, z, size));
        }
    }

    render() {
        this.renderer.render(this.scene, this.camera);
    }

    handleInput(e) {
        const rect = this.renderer.domElement.getBoundingClientRect();
        this.mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        this.mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
        const target = new THREE.Vector3();
        this.raycaster.setFromCamera(this.mouse, this.camera);
        this.raycaster.ray.intersectPlane(plane, target);
        this.player.setTarget(target.x, target.z);
    }

    checkEvolution() {
        if (this.game.state.eats >= 25) {
            this.game.state.level += 1;
            this.game.state.eats = 0;
            setTimeout(() => {
                const scene = new MammalScene(this.game);
                scene.player.size = 30;
                this.game.changeScene(scene);
            }, 1500);
        }
    }
}

class MammalScene extends Scene {
    constructor(game) {
        super(game);
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x90ee90);
        this.camera = new THREE.OrthographicCamera(-350, 350, 550, -550, 1, 1000);
        this.camera.position.set(0, 400, 0);
        this.camera.lookAt(0, 0, 0);
        this.renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('gameCanvas') });
        this.renderer.setSize(700, 1100);
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

        const ambientLight = new THREE.AmbientLight(0x404040, 0.6);
        this.scene.add(ambientLight);
        const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
        directionalLight.position.set(100, 100, 50);
        directionalLight.castShadow = true;
        directionalLight.shadowMapSize.width = 2048;
        directionalLight.shadowMapSize.height = 2048;
        this.scene.add(directionalLight);

        const planeGeometry = new THREE.PlaneGeometry(700, 1100);
        const planeMaterial = new THREE.MeshPhongMaterial({ color: 0x556b2f, shininess: 10 });
        const plane = new THREE.Mesh(planeGeometry, planeMaterial);
        plane.rotation.x = -Math.PI / 2;
        plane.receiveShadow = true;
        this.scene.add(plane);

        this.trees = [];
        for (let i = 0; i < 15; i++) {
            const x = (Math.random() - 0.5) * 600;
            const z = (Math.random() - 0.5) * 1000;
            this.trees.push(new Tree(this.scene, x, 0, z));
        }

        this.raycaster = new THREE.Raycaster();
        this.mouse = new THREE.Vector2();

        this.player = new Mammal(this.scene, 0, 0, 0);
        this.enemies = [];
        this.init();
    }

    init() {
        this.enemies.forEach(e => e.remove());
        this.enemies = [];
        for (let i = 0; i < 5; i++) {
            const size = Math.random() * 20 + 30;
            const x = (Math.random() - 0.5) * 700;
            const z = (Math.random() - 0.5) * 1100;
            this.enemies.push(new EnemyBeast(this.scene, x, 0, z, size));
        }
    }

    update(deltaTime) {
        this.player.update(deltaTime);
        this.enemies.forEach(enemy => enemy.update(deltaTime));

        this.enemies.forEach((enemy, index) => {
            if (this.player.collidesWith(enemy)) {
                if (this.player.size > enemy.size) {
                    enemy.remove();
                    this.player.size += enemy.size * 0.1;
                    this.game.state.score += 3;
                    this.game.state.eats += 1;
                    this.enemies.splice(index, 1);
                    this.checkEvolution();
                } else {
                    this.game.gameOver();
                }
            }
        });

        if (this.enemies.length < 4) {
            const size = Math.random() * 20 + 30;
            const x = (Math.random() - 0.5) * 700;
            const z = (Math.random() - 0.5) * 1100;
            this.enemies.push(new EnemyBeast(this.scene, x, 0, z, size));
        }
    }

    render() {
        this.renderer.render(this.scene, this.camera);
    }

    handleInput(e) {
        const rect = this.renderer.domElement.getBoundingClientRect();
        this.mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        this.mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
        const target = new THREE.Vector3();
        this.raycaster.setFromCamera(this.mouse, this.camera);
        this.raycaster.ray.intersectPlane(plane, target);
        this.player.setTarget(target.x, target.z);
    }

    checkEvolution() {
        if (this.game.state.eats >= 25) {
            this.game.state.level += 1;
            this.game.state.eats = 0;
            setTimeout(() => {
                const scene = new PrimateScene(this.game);
                scene.player.size = 25;
                this.game.changeScene(scene);
            }, 1500);
        }
    }
}

class PrimateScene extends Scene {
    constructor(game) {
        super(game);
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x87ceeb);
        this.camera = new THREE.OrthographicCamera(-350, 350, 550, -550, 1, 1000);
        this.camera.position.set(0, 300, 0);
        this.camera.lookAt(0, 0, 0);
        this.renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('gameCanvas') });
        this.renderer.setSize(700, 1100);
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

        const ambientLight = new THREE.AmbientLight(0x404040, 0.6);
        this.scene.add(ambientLight);
        const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
        directionalLight.position.set(100, 100, 50);
        directionalLight.castShadow = true;
        directionalLight.shadowMapSize.width = 2048;
        directionalLight.shadowMapSize.height = 2048;
        this.scene.add(directionalLight);

        const planeGeometry = new THREE.PlaneGeometry(700, 1100);
        const planeMaterial = new THREE.MeshPhongMaterial({ color: 0x8b7355, shininess: 30 });
        const plane = new THREE.Mesh(planeGeometry, planeMaterial);
        plane.rotation.x = -Math.PI / 2;
        plane.receiveShadow = true;
        this.scene.add(plane);

        this.trees = [];
        for (let i = 0; i < 20; i++) {
            const x = (Math.random() - 0.5) * 600;
            const z = (Math.random() - 0.5) * 1000;
            this.trees.push(new Tree(this.scene, x, 0, z));
        }

        this.raycaster = new THREE.Raycaster();
        this.mouse = new THREE.Vector2();

        this.player = new Primate(this.scene, 0, 0, 0);
        this.enemies = [];
        this.init();
    }

    init() {
        this.enemies.forEach(e => e.remove());
        this.enemies = [];
        for (let i = 0; i < 4; i++) {
            const size = Math.random() * 15 + 20;
            const x = (Math.random() - 0.5) * 700;
            const z = (Math.random() - 0.5) * 1100;
            this.enemies.push(new EnemyPrimate(this.scene, x, 0, z, size));
        }
    }

    update(deltaTime) {
        this.player.update(deltaTime);
        this.enemies.forEach(enemy => enemy.update(deltaTime));

        this.enemies.forEach((enemy, index) => {
            if (this.player.collidesWith(enemy)) {
                if (this.player.size > enemy.size) {
                    enemy.remove();
                    this.player.size += enemy.size * 0.1;
                    this.game.state.score += 3;
                    this.game.state.eats += 1;
                    this.enemies.splice(index, 1);
                    this.checkEvolution();
                } else {
                    this.game.gameOver();
                }
            }
        });

        if (this.enemies.length < 3) {
            const size = Math.random() * 15 + 20;
            const x = (Math.random() - 0.5) * 700;
            const z = (Math.random() - 0.5) * 1100;
            this.enemies.push(new EnemyPrimate(this.scene, x, 0, z, size));
        }
    }

    render() {
        this.renderer.render(this.scene, this.camera);
    }

    handleInput(e) {
        const rect = this.renderer.domElement.getBoundingClientRect();
        this.mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        this.mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
        const target = new THREE.Vector3();
        this.raycaster.setFromCamera(this.mouse, this.camera);
        this.raycaster.ray.intersectPlane(plane, target);
        this.player.setTarget(target.x, target.z);
    }

    checkEvolution() {
        if (this.game.state.eats >= 25) {
            this.game.state.level += 1;
            this.game.state.eats = 0;
            setTimeout(() => {
                this.game.changeScene(new HumanScene(this.game));
            }, 1500);
        }
    }
}

class HumanScene extends Scene {
    constructor(game) {
        super(game);
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x87CEEB);
        this.camera = new THREE.OrthographicCamera(-350, 350, 550, -550, 1, 1000);
        this.camera.position.set(0, 300, 0);
        this.camera.lookAt(0, 0, 0);
        this.renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('gameCanvas') });
        this.renderer.setSize(700, 1100);
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

        const ambientLight = new THREE.AmbientLight(0x404040, 0.6);
        this.scene.add(ambientLight);
        const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
        directionalLight.position.set(100, 100, 50);
        directionalLight.castShadow = true;
        directionalLight.shadow.mapSize.width = 2048;
        directionalLight.shadow.mapSize.height = 2048;
        this.scene.add(directionalLight);

        const planeGeometry = new THREE.PlaneGeometry(700, 1100);
        const planeMaterial = new THREE.MeshPhongMaterial({ color: 0x8B7355, shininess: 30 });
        const plane = new THREE.Mesh(planeGeometry, planeMaterial);
        plane.rotation.x = -Math.PI / 2;
        plane.receiveShadow = true;
        this.scene.add(plane);

        this.raycaster = new THREE.Raycaster();
        this.mouse = new THREE.Vector2();

        this.player = new Human(this.scene, 0, 0, 0, true);
        this.tents = [];
        this.humans = [];
        this.humanoids = [];
        this.init();
    }

    init() {
        this.tents.forEach(t => t.remove());
        this.humans.forEach(h => h.remove());
        this.humanoids.forEach(h => h.remove());
        this.tents = [];
        this.humans = [];
        this.humanoids = [];

        for (let i = 0; i < 5; i++) {
            const x = (Math.random() - 0.5) * 500;
            const z = (Math.random() - 0.5) * 800;
            this.tents.push(new Tent(this.scene, x, 0, z));
            this.humans.push(new Human(this.scene, x, 0, z));
        }

        for (let i = 0; i < 3; i++) {
            const x = (Math.random() - 0.5) * 500;
            const z = (Math.random() - 0.5) * 800;
            this.tents.push(new Tent(this.scene, x, 0, z));
            this.humanoids.push(new Humanoid(this.scene, x, 0, z));
        }
    }

    update(deltaTime) {
        this.player.update(deltaTime);
    }

    render() {
        this.renderer.render(this.scene, this.camera);
    }

    handleInput(e) {
        const rect = this.renderer.domElement.getBoundingClientRect();
        this.mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        this.mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
        const target = new THREE.Vector3();
        this.raycaster.setFromCamera(this.mouse, this.camera);
        this.raycaster.ray.intersectPlane(plane, target);
        this.player.setTarget(target.x, target.z);
    }
}
