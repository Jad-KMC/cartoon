import math, struct, base64, re

def make_vertical_grid_mesh(half_w, half_h, rows=13):
    """
    Build a 3 x rows (rows >= 3) soft-mesh with perimeter ContourMeshVertex
    followed by interior MeshVertex column, plus smooth cosine-blended
    dual-bone weights across rows 2..(rows-3) so the knee bends like silky fur!
    """
    cols = 3
    # Build grid coords (r, c) -> (x, y, u, v, w_thigh, w_shin)
    def weight_for_v(v):
        # Cosine smoothstep from v=0.14 (100% thigh) to v=0.86 (100% shin)
        v0, v1 = 0.14, 0.86
        if v <= v0:
            return 255, 0
        if v >= v1:
            return 0, 255
        t = (v - v0) / (v1 - v0)
        s = 0.5 - 0.5 * math.cos(math.pi * t) # 0 -> 1 smoothly
        w2 = int(round(255 * s))
        w1 = 255 - w2
        return w1, w2

    def weight_xml(w1, w2):
        if w2 == 0:
            return '<Weight values="255" indices="1"/>'
        if w1 == 0:
            return '<Weight values="255" indices="2"/>'
        # Rive packed byte encoding: bone index 1 in low byte (1), bone index 2 in second byte (2<<8 = 512) -> 513
        # weights: low byte = w1, second byte = w2 -> w1 + (w2 << 8)
        val = w1 + (w2 << 8)
        return f'<Weight values="{val}" indices="513"/>'

    # Order vertices: Contour perimeter clockwise starting top-left (0,0),
    # then interior center column (r=1..rows-2, c=1).
    grid_idx = {}
    verts_xml = []

    def add_vert(r, c, contour=True):
        u = c / 2.0
        v = r / float(rows - 1)
        x = -half_w + 2.0 * half_w * u
        y = -half_h + 2.0 * half_h * v
        w1, w2 = weight_for_v(v)
        tag = "ContourMeshVertex" if contour else "MeshVertex"
        verts_xml.append(
            f'                <{tag} x="{x:.1f}" y="{y:.1f}" u="{u:.4g}" v="{v:.4f}">{weight_xml(w1, w2)}</{tag}>'
        )
        idx = len(verts_xml) - 1
        grid_idx[(r, c)] = idx
        return idx

    # Top row L->R
    for c in [0, 1, 2]:
        add_vert(0, c, True)
    # Right edge top+1 -> bot-1
    for r in range(1, rows - 1):
        add_vert(r, 2, True)
    # Bottom row R->L
    for c in [2, 1, 0]:
        add_vert(rows - 1, c, True)
    # Left edge bot-1 -> top+1
    for r in range(rows - 2, 0, -1):
        add_vert(r, 0, True)
    # Interior center column
    for r in range(1, rows - 1):
        add_vert(r, 1, False)

    # Triangulate all (rows-1) * 2 quads -> 4 * (rows-1) triangles
    tri_indices = []
    for r in range(rows - 1):
        for c in range(2):
            tl = grid_idx[(r, c)]
            tr = grid_idx[(r, c + 1)]
            bl = grid_idx[(r + 1, c)]
            br = grid_idx[(r + 1, c + 1)]
            tri_indices.extend([tl, tr, br, tl, br, bl])

    # Rive triangleIndexBytes = little-endian uint16 array base64
    raw = bytes(tri_indices)
    b64 = base64.b64encode(raw).decode("ascii")
    return b64, "\n".join(verts_xml)

def make_horizontal_foot_mesh(half_w, half_h, cols=7):
    """
    Build a cols x 3 horizontal soft-mesh for Koala's bare foot!
    Columns u=0..1 go from Heel (left, 100% FootBaseBone) across the arch/ball
    (smoothly blended u=0.45..0.72) to Toes (right, 100% FootToeBone).
    """
    rows = 3
    def weight_for_u(u):
        u0, u1 = 0.44, 0.76
        if u <= u0:
            return 255, 0
        if u >= u1:
            return 0, 255
        t = (u - u0) / (u1 - u0)
        s = 0.5 - 0.5 * math.cos(math.pi * t)
        w2 = int(round(255 * s))
        return 255 - w2, w2

    def weight_xml(w1, w2):
        if w2 == 0:
            return '<Weight values="255" indices="1"/>'
        if w1 == 0:
            return '<Weight values="255" indices="2"/>'
        return f'<Weight values="{w1 + (w2 << 8)}" indices="513"/>'

    grid_idx = {}
    verts_xml = []
    def add_vert(r, c, contour=True):
        u = c / float(cols - 1)
        v = r / 2.0
        x = -half_w + 2.0 * half_w * u
        y = -half_h + 2.0 * half_h * v
        w1, w2 = weight_for_u(u)
        tag = "ContourMeshVertex" if contour else "MeshVertex"
        verts_xml.append(
            f'                <{tag} x="{x:.2f}" y="{y:.2f}" u="{u:.4f}" v="{v:.4g}">{weight_xml(w1, w2)}</{tag}>'
        )
        idx = len(verts_xml) - 1
        grid_idx[(r, c)] = idx

    # Top row L->R
    for c in range(cols):
        add_vert(0, c, True)
    # Right edge mid
    add_vert(1, cols - 1, True)
    # Bottom row R->L
    for c in range(cols - 1, -1, -1):
        add_vert(2, c, True)
    # Left edge mid
    add_vert(1, 0, True)
    # Interior mid row
    for c in range(1, cols - 1):
        add_vert(1, c, False)

    tri_indices = []
    for r in range(2):
        for c in range(cols - 1):
            tl = grid_idx[(r, c)]
            tr = grid_idx[(r, c + 1)]
            bl = grid_idx[(r + 1, c)]
            br = grid_idx[(r + 1, c + 1)]
            tri_indices.extend([tl, tr, br, tl, br, bl])

    raw = bytes(tri_indices)
    b64 = base64.b64encode(raw).decode("ascii")
    return b64, "\n".join(verts_xml)

# Generate smooth 39-vertex LegL & LegR meshes
leg_l_b64, leg_l_verts = make_vertical_grid_mesh(40.0, 71.0, rows=13)
leg_r_b64, leg_r_verts = make_vertical_grid_mesh(36.0, 68.5, rows=13)

# Generate smooth 21-vertex (7x3) flexing FootL_Bare & FootR_Bare meshes!
# foot_right.png is 116x132:
#   Near L (scale 0.49, off 3.2, -2.5): half_w = 58*0.49 = 28.42, half_h = 66*0.49 = 32.34, center world = (338+3.2, 618-2.5) = (341.2, 615.5)
#   Far  R (scale 0.445, off 1.6, -2.5): half_w = 58*0.445 = 25.81, half_h = 66*0.445 = 29.37, center world = (380+1.6, 608-2.5) = (381.6, 605.5)
foot_l_b64, foot_l_verts = make_horizontal_foot_mesh(28.42, 32.34, cols=7)
foot_r_b64, foot_r_verts = make_horizontal_foot_mesh(25.81, 29.37, cols=7)

with open("scene.rml", "r") as f:
    rml = f.read()

# 1. Replace Layers 5A..8 (BootLVisual, LegLMeshImg, FootLVisual, BootRVisual, LegRMeshImg, FootRVisual)
# Notice:
# - FootLBaseBone (0:880) & FootLToeBone (0:881) live inside FootLAnkleRoll (0:871) at bind world (338, 636) -> toe break (350, 636)!
# - FootL_Bare (0:244) lives as a top-level Artboard Image right behind LegLMeshImg (Layer 6) skinned to 0:880 & 0:881 so it follows FootLAnkleRoll AND bends smoothly at the toes!
# - FootL_BootBack (0:246) stays inside FootLAnkleRoll (rigid boot back rim behind leg ankle, aligned at y=-3.5!).
# - BootLVisual (Layer 5A) stays in front of LegLMeshImg with rigid FootL_Boot (0:245) at y=-3.5 rotating via BootLAnkleRoll (0:870)!

new_legs_section = f'''        <!-- [LAYER 5A] NEAR / LEFT RAIN BOOT FRONT (RIGID RUBBER BOOT ROTATING FROM HEEL/TOE CONTACTS!) -->
        <Node x="338" y="618" name="BootLVisual" id="0:306">
            <TranslationConstraint targetId="0:243" name="BootLPosFollow"/>
            <Node x="0" y="0" rotation="0" name="BootLAnkleRoll" id="0:870">
                <Image x="8.5" y="-3.5" scaleX="0.58" scaleY="0.58" opacity="0" assetId="0:146" name="FootL_Boot" id="0:245"/>
            </Node>
        </Node>

        <!-- [LAYER 5] NEAR / LEFT LEG: 39-VERTEX (3x13) COSINE-BLENDED SOFT-MESH (ZERO KNEE KINK!) -->
        <Image x="338" y="555" assetId="0:103" name="LegLMeshImg" id="0:330">
            <Mesh triangleIndexBytes="{leg_l_b64}" name="LegLMesh" id="0:331">
{leg_l_verts}
                <Skin tx="338" ty="555" name="LegLSkin">
                    <Tendon boneId="0:240" xx="0" xy="1" yx="-1" yy="0" tx="338" ty="492" name="T_ThighL"/>
                    <Tendon boneId="0:241" xx="0" xy="1" yx="-1" yy="0" tx="338" ty="555" name="T_ShinL"/>
                </Skin>
            </Mesh>
        </Image>

        <!-- [LAYER 6A] NEAR / LEFT 2-BONE SOFT-MESH FLEXING BARE FOOT (BENDS AT BALL OF FOOT DURING HEEL-PEEL!) -->
        <Image x="341.2" y="615.5" opacity="1" assetId="0:105" name="FootL_Bare" id="0:244">
            <Mesh triangleIndexBytes="{foot_l_b64}" name="FootLBareMesh" id="0:884">
{foot_l_verts}
                <Skin tx="341.2" ty="615.5" name="FootLBareSkin">
                    <Tendon boneId="0:880" xx="1" xy="0" yx="0" yy="1" tx="338" ty="636" name="T_FootLBase"/>
                    <Tendon boneId="0:881" xx="1" xy="0" yx="0" yy="1" tx="352" ty="636" name="T_FootLToe"/>
                </Skin>
            </Mesh>
        </Image>

        <!-- [LAYER 6B] NEAR / LEFT FOOT SKELETON DRIVER + RIGID BOOT BACK-RIM (BEHIND LEG ANKLE!) -->
        <Node x="338" y="618" name="FootLVisual" id="0:302">
            <TranslationConstraint targetId="0:243" name="FootLPosFollow"/>
            <Node x="0" y="0" rotation="0" name="FootLAnkleRoll" id="0:871">
                <RootBone x="0" y="18" length="14" rotation="0" name="FootLBaseBone" id="0:880">
                    <Bone length="18" rotation="0" name="FootLToeBone" id="0:881"/>
                </RootBone>
                <Image x="8.5" y="-3.5" scaleX="0.58" scaleY="0.58" opacity="0" assetId="0:156" name="FootL_BootBack" id="0:246"/>
            </Node>
        </Node>

        <!-- [LAYER 7A] FAR / RIGHT RAIN BOOT FRONT (HIGHER & SMALLER IN 3/4 DEPTH, RIGID RUBBER BOOT!) -->
        <Node x="380" y="608" name="BootRVisual" id="0:307">
            <TranslationConstraint targetId="0:253" name="BootRPosFollow"/>
            <Node x="0" y="0" rotation="0" name="BootRAnkleRoll" id="0:872">
                <Image x="7.5" y="-3.0" scaleX="0.52" scaleY="0.52" opacity="0" assetId="0:146" name="FootR_Boot" id="0:255"/>
            </Node>
        </Node>

        <!-- [LAYER 7] FAR / RIGHT LEG: 39-VERTEX (3x13) COSINE-BLENDED SOFT-MESH (ZERO KNEE KINK!) -->
        <Image x="380" y="547" assetId="0:104" name="LegRMeshImg" id="0:320">
            <Mesh triangleIndexBytes="{leg_r_b64}" name="LegRMesh" id="0:321">
{leg_r_verts}
                <Skin tx="380" ty="547" name="LegRSkin">
                    <Tendon boneId="0:250" xx="0" xy="1" yx="-1" yy="0" tx="380" ty="486" name="T_ThighR"/>
                    <Tendon boneId="0:251" xx="0" xy="1" yx="-1" yy="0" tx="380" ty="547" name="T_ShinR"/>
                </Skin>
            </Mesh>
        </Image>

        <!-- [LAYER 8A] FAR / RIGHT 2-BONE SOFT-MESH FLEXING BARE FOOT (BENDS AT BALL OF FOOT DURING HEEL-PEEL!) -->
        <Image x="381.6" y="605.5" opacity="1" assetId="0:105" name="FootR_Bare" id="0:254">
            <Mesh triangleIndexBytes="{foot_r_b64}" name="FootRBareMesh" id="0:885">
{foot_r_verts}
                <Skin tx="381.6" ty="605.5" name="FootRBareSkin">
                    <Tendon boneId="0:882" xx="1" xy="0" yx="0" yy="1" tx="380" ty="624" name="T_FootRBase"/>
                    <Tendon boneId="0:883" xx="1" xy="0" yx="0" yy="1" tx="392" ty="624" name="T_FootRToe"/>
                </Skin>
            </Mesh>
        </Image>

        <!-- [LAYER 8B] FAR / RIGHT FOOT SKELETON DRIVER + RIGID BOOT BACK-RIM (BEHIND FAR LEG ANKLE!) -->
        <Node x="380" y="608" name="FootRVisual" id="0:301">
            <TranslationConstraint targetId="0:253" name="FootRPosFollow"/>
            <Node x="0" y="0" rotation="0" name="FootRAnkleRoll" id="0:873">
                <RootBone x="0" y="16" length="12" rotation="0" name="FootRBaseBone" id="0:882">
                    <Bone length="16" rotation="0" name="FootRToeBone" id="0:883"/>
                </RootBone>
                <Image x="7.5" y="-3.0" scaleX="0.52" scaleY="0.52" opacity="0" assetId="0:156" name="FootR_BootBack" id="0:256"/>
            </Node>
        </Node>'''

pat_legs = re.compile(
    r'        <!-- \[LAYER 5A\].*?        <!-- \[LAYER 9\]',
    re.S
)
rml_new, n1 = pat_legs.subn(new_legs_section + "\n\n        <!-- [LAYER 9]", rml)
assert n1 == 1, f"Expected 1 leg block replacement, got {n1}"

# 2. Compute exact walk_calm (0:801) keyframes with strict non-crossing lanes & exact heel/toe pins!
HL = (0.1, 26.4)
TL = (16.9, 26.4)
HR = (-1.2, 23.8)
TR = (14.1, 23.8)
GY_L = 618.0 + 26.4
GY_R = 608.0 + 23.8

def ankle_for_pin(gx, gy, px, py, theta):
    return (
        gx - (px * math.cos(theta) - py * math.sin(theta)),
        gy - (px * math.sin(theta) + py * math.cos(theta)),
    )

L_k = {
    0:  (*ankle_for_pin(349 + HL[0], GY_L, HL[0], HL[1], -0.30), -0.30,  0.00),
    6:  (341.0, 618.0,  0.00,  0.00),
    12: (331.0, 618.0,  0.00,  0.00),
    18: (*ankle_for_pin(321 + TL[0], GY_L, TL[0], TL[1], +0.22), +0.22, -0.22),
    24: (*ankle_for_pin(315 + TL[0], GY_L, TL[0], TL[1], +0.42), +0.42, -0.40),
    30: (322.0, 594.0, +0.26, -0.06),
    36: (336.0, 586.0, +0.06,  0.00),
    42: (348.0, 602.0, -0.22,  0.06),
}
R_k = {
    0:  (*ankle_for_pin(368 + TR[0], GY_R, TR[0], TR[1], +0.42), +0.42, -0.40),
    6:  (374.0, 584.0, +0.26, -0.06),
    12: (388.0, 576.0, +0.06,  0.00),
    18: (400.0, 592.0, -0.22,  0.06),
    24: (*ankle_for_pin(401 + HR[0], GY_R, HR[0], HR[1], -0.30), -0.30,  0.00),
    30: (393.0, 608.0,  0.00,  0.00),
    36: (383.0, 608.0,  0.00,  0.00),
    42: (*ankle_for_pin(373 + TR[0], GY_R, TR[0], TR[1], +0.22), +0.22, -0.22),
}
P_k = {
    0:  (358.0, 519.0),
    6:  (350.0, 525.0),
    12: (348.0, 515.0),
    18: (352.0, 514.0),
    24: (360.0, 519.0),
    30: (368.0, 525.0),
    36: (370.0, 515.0),
    42: (366.0, 514.0),
}

def kf_curve(frames_vals, interp_map=None):
    out = []
    frames = sorted(frames_vals.keys())
    for f in frames:
        v = frames_vals[f]
        it = (interp_map or {}).get(f, "cubic")
        if it == "linear":
            out.append(f'                    <KeyFrameDouble value="{v:.2f}" interpolationType="linear" frame="{f}"/>')
        else:
            out.append(f'                    <KeyFrameDouble value="{v:.2f}" interpolationType="cubic" frame="{f}"><CubicEaseInterpolator x1="0.42" y1="0" x2="0.58" y2="1"/></KeyFrameDouble>')
    v0 = frames_vals[0]
    out.append(f'                    <KeyFrameDouble value="{v0:.2f}" interpolationType="linear" frame="48"/>')
    return "\n".join(out)

# Use LINEAR interpolation on planted stance frames (constant treadmill speed = ZERO sliding!)
# and CUBIC easing on swing & roll transitions!
L_stance_lin = {0: "linear", 6: "linear", 12: "linear", 18: "linear"}
R_stance_lin = {24: "linear", 30: "linear", 36: "linear", 42: "linear"}

# Build updated Idle (with subtle weight shift between feet for Idle & Pajamas!) + Walk + Grab + Wave
new_idle_walk = f'''        <!-- 0: IDLE STAND (True 3/4 Stance + Subtle Weight Shift Between Feet for Idle & Pajamas + Flat Feet!) -->
        <LinearAnimation loopValue="loop" duration="120" name="idle_stand" id="0:800">
            <KeyedObject objectId="0:230">
                <KeyedProperty propertyKey="90">
                    <KeyFrameDouble value="360" interpolationType="cubic" frame="0"><CubicEaseInterpolator x1="0.42" y1="0" x2="0.58" y2="1"/></KeyFrameDouble>
                    <KeyFrameDouble value="354" interpolationType="cubic" frame="30"><CubicEaseInterpolator x1="0.42" y1="0" x2="0.58" y2="1"/></KeyFrameDouble>
                    <KeyFrameDouble value="360" interpolationType="cubic" frame="60"><CubicEaseInterpolator x1="0.42" y1="0" x2="0.58" y2="1"/></KeyFrameDouble>
                    <KeyFrameDouble value="365" interpolationType="cubic" frame="90"><CubicEaseInterpolator x1="0.42" y1="0" x2="0.58" y2="1"/></KeyFrameDouble>
                    <KeyFrameDouble value="360" interpolationType="linear" frame="120"/>
                </KeyedProperty>
                <KeyedProperty propertyKey="91">
                    <KeyFrameDouble value="514" interpolationType="cubic" frame="0"><CubicEaseInterpolator x1="0.42" y1="0" x2="0.58" y2="1"/></KeyFrameDouble>
                    <KeyFrameDouble value="519" interpolationType="cubic" frame="60"><CubicEaseInterpolator x1="0.42" y1="0" x2="0.58" y2="1"/></KeyFrameDouble>
                    <KeyFrameDouble value="514" interpolationType="linear" frame="120"/>
                </KeyedProperty>
            </KeyedObject>
            <KeyedObject objectId="0:231">
                <KeyedProperty propertyKey="15">
                    <KeyFrameDouble value="0" interpolationType="cubic" frame="0"><CubicEaseInterpolator x1="0.42" y1="0" x2="0.58" y2="1"/></KeyFrameDouble>
                    <KeyFrameDouble value="-0.018" interpolationType="cubic" frame="30"><CubicEaseInterpolator x1="0.42" y1="0" x2="0.58" y2="1"/></KeyFrameDouble>
                    <KeyFrameDouble value="0" interpolationType="cubic" frame="60"><CubicEaseInterpolator x1="0.42" y1="0" x2="0.58" y2="1"/></KeyFrameDouble>
                    <KeyFrameDouble value="0.018" interpolationType="cubic" frame="90"><CubicEaseInterpolator x1="0.42" y1="0" x2="0.58" y2="1"/></KeyFrameDouble>
                    <KeyFrameDouble value="0" interpolationType="linear" frame="120"/>
                </KeyedProperty>
            </KeyedObject>
            <KeyedObject objectId="0:232">
                <KeyedProperty propertyKey="15">
                    <KeyFrameDouble value="-0.025" interpolationType="cubic" frame="0"><CubicEaseInterpolator x1="0.42" y1="0" x2="0.58" y2="1"/></KeyFrameDouble>
                    <KeyFrameDouble value="0.025" interpolationType="cubic" frame="60"><CubicEaseInterpolator x1="0.42" y1="0" x2="0.58" y2="1"/></KeyFrameDouble>
                    <KeyFrameDouble value="-0.025" interpolationType="linear" frame="120"/>
                </KeyedProperty>
            </KeyedObject>
            <KeyedObject objectId="0:220">
                <KeyedProperty propertyKey="13"><KeyFrameDouble value="338" frame="0"/></KeyedProperty>
                <KeyedProperty propertyKey="14"><KeyFrameDouble value="618" frame="0"/></KeyedProperty>
            </KeyedObject>
            <KeyedObject objectId="0:221">
                <KeyedProperty propertyKey="13"><KeyFrameDouble value="380" frame="0"/></KeyedProperty>
                <KeyedProperty propertyKey="14"><KeyFrameDouble value="608" frame="0"/></KeyedProperty>
            </KeyedObject>
            <KeyedObject objectId="0:870"><KeyedProperty propertyKey="15"><KeyFrameDouble value="0" frame="0"/></KeyedProperty></KeyedObject>
            <KeyedObject objectId="0:871"><KeyedProperty propertyKey="15"><KeyFrameDouble value="0" frame="0"/></KeyedProperty></KeyedObject>
            <KeyedObject objectId="0:872"><KeyedProperty propertyKey="15"><KeyFrameDouble value="0" frame="0"/></KeyedProperty></KeyedObject>
            <KeyedObject objectId="0:873"><KeyedProperty propertyKey="15"><KeyFrameDouble value="0" frame="0"/></KeyedProperty></KeyedObject>
            <KeyedObject objectId="0:881"><KeyedProperty propertyKey="15"><KeyFrameDouble value="0" frame="0"/></KeyedProperty></KeyedObject>
            <KeyedObject objectId="0:883"><KeyedProperty propertyKey="15"><KeyFrameDouble value="0" frame="0"/></KeyedProperty></KeyedObject>
            <KeyedObject objectId="0:222">
                <KeyedProperty propertyKey="13">
                    <KeyFrameDouble value="266" interpolationType="cubic" frame="0"><CubicEaseInterpolator x1="0.42" y1="0" x2="0.58" y2="1"/></KeyFrameDouble>
                    <KeyFrameDouble value="272" interpolationType="cubic" frame="60"><CubicEaseInterpolator x1="0.42" y1="0" x2="0.58" y2="1"/></KeyFrameDouble>
                    <KeyFrameDouble value="266" interpolationType="linear" frame="120"/>
                </KeyedProperty>
                <KeyedProperty propertyKey="14"><KeyFrameDouble value="514" frame="0"/></KeyedProperty>
            </KeyedObject>
            <KeyedObject objectId="0:223">
                <KeyedProperty propertyKey="13">
                    <KeyFrameDouble value="450" interpolationType="cubic" frame="0"><CubicEaseInterpolator x1="0.42" y1="0" x2="0.58" y2="1"/></KeyFrameDouble>
                    <KeyFrameDouble value="444" interpolationType="cubic" frame="60"><CubicEaseInterpolator x1="0.42" y1="0" x2="0.58" y2="1"/></KeyFrameDouble>
                    <KeyFrameDouble value="450" interpolationType="linear" frame="120"/>
                </KeyedProperty>
                <KeyedProperty propertyKey="14"><KeyFrameDouble value="514" frame="0"/></KeyedProperty>
            </KeyedObject>
            <KeyedObject objectId="0:269"><KeyedProperty propertyKey="296"><KeyFrameId value="0:270" frame="0"/></KeyedProperty></KeyedObject>
            <KeyedObject objectId="0:289"><KeyedProperty propertyKey="296"><KeyFrameId value="0:290" frame="0"/></KeyedProperty></KeyedObject>
            <KeyedObject objectId="0:296"><KeyedProperty propertyKey="18"><KeyFrameDouble value="0" frame="0"/></KeyedProperty></KeyedObject>
            <KeyedObject objectId="0:297"><KeyedProperty propertyKey="18"><KeyFrameDouble value="0" frame="0"/></KeyedProperty></KeyedObject>
        </LinearAnimation>

        <!-- 1: WALK CALM (Non-Crossing Foot Lanes + Double-Support Ground Contact + 2-Bone Flexing Feet + Rigid Boot Roll + Weight Shift!) -->
        <LinearAnimation loopValue="loop" duration="48" name="walk_calm" id="0:801">
            <!-- Pelvis Weight Shift Over Planted Foot (pk90) + Down/Passing/Up Arc (pk91) -->
            <KeyedObject objectId="0:230">
                <KeyedProperty propertyKey="90">
{kf_curve({f: P_k[f][0] for f in P_k})}
                </KeyedProperty>
                <KeyedProperty propertyKey="91">
{kf_curve({f: P_k[f][1] for f in P_k})}
                </KeyedProperty>
            </KeyedObject>
            <!-- Torso Follows Weight Shift Naturally -->
            <KeyedObject objectId="0:231">
                <KeyedProperty propertyKey="15">
                    <KeyFrameDouble value="0.01" interpolationType="cubic" frame="0"><CubicEaseInterpolator x1="0.42" y1="0" x2="0.58" y2="1"/></KeyFrameDouble>
                    <KeyFrameDouble value="-0.025" interpolationType="cubic" frame="12"><CubicEaseInterpolator x1="0.42" y1="0" x2="0.58" y2="1"/></KeyFrameDouble>
                    <KeyFrameDouble value="0.01" interpolationType="cubic" frame="24"><CubicEaseInterpolator x1="0.42" y1="0" x2="0.58" y2="1"/></KeyFrameDouble>
                    <KeyFrameDouble value="0.035" interpolationType="cubic" frame="36"><CubicEaseInterpolator x1="0.42" y1="0" x2="0.58" y2="1"/></KeyFrameDouble>
                    <KeyFrameDouble value="0.01" interpolationType="linear" frame="48"/>
                </KeyedProperty>
            </KeyedObject>
            <KeyedObject objectId="0:232">
                <KeyedProperty propertyKey="15">
                    <KeyFrameDouble value="-0.01" interpolationType="cubic" frame="0"><CubicEaseInterpolator x1="0.42" y1="0" x2="0.58" y2="1"/></KeyFrameDouble>
                    <KeyFrameDouble value="0.02" interpolationType="cubic" frame="12"><CubicEaseInterpolator x1="0.42" y1="0" x2="0.58" y2="1"/></KeyFrameDouble>
                    <KeyFrameDouble value="-0.01" interpolationType="cubic" frame="24"><CubicEaseInterpolator x1="0.42" y1="0" x2="0.58" y2="1"/></KeyFrameDouble>
                    <KeyFrameDouble value="-0.025" interpolationType="cubic" frame="36"><CubicEaseInterpolator x1="0.42" y1="0" x2="0.58" y2="1"/></KeyFrameDouble>
                    <KeyFrameDouble value="-0.01" interpolationType="linear" frame="48"/>
                </KeyedProperty>
            </KeyedObject>
            <!-- NEAR / LEFT Foot IK Target (STRICT LANE x in [322..348], ZERO CROSSING, DOUBLE-SUPPORT PINNED!) -->
            <KeyedObject objectId="0:220">
                <KeyedProperty propertyKey="13">
{kf_curve({f: L_k[f][0] for f in L_k}, L_stance_lin)}
                </KeyedProperty>
                <KeyedProperty propertyKey="14">
{kf_curve({f: L_k[f][1] for f in L_k}, L_stance_lin)}
                </KeyedProperty>
            </KeyedObject>
            <!-- FAR / RIGHT Foot IK Target (STRICT LANE x in [374..400], ZERO CROSSING, DOUBLE-SUPPORT PINNED!) -->
            <KeyedObject objectId="0:221">
                <KeyedProperty propertyKey="13">
{kf_curve({f: R_k[f][0] for f in R_k}, R_stance_lin)}
                </KeyedProperty>
                <KeyedProperty propertyKey="14">
{kf_curve({f: R_k[f][1] for f in R_k}, R_stance_lin)}
                </KeyedProperty>
            </KeyedObject>
            <!-- Heel-Strike(-0.30) -> Flat(0) -> Heel-Peel(+0.22 -> +0.42) -> Swing Foot Roll (Near L Boot + Bare) -->
            <KeyedObject objectId="0:870">
                <KeyedProperty propertyKey="15">
{kf_curve({f: L_k[f][2] for f in L_k}, {6: "linear"})}
                </KeyedProperty>
            </KeyedObject>
            <KeyedObject objectId="0:871">
                <KeyedProperty propertyKey="15">
{kf_curve({f: L_k[f][2] for f in L_k}, {6: "linear"})}
                </KeyedProperty>
            </KeyedObject>
            <!-- Soft-Mesh Bare Toe Counter-Bend on Near L (Toes Stay Flat on Floor While Heel Peels Up!) -->
            <KeyedObject objectId="0:881">
                <KeyedProperty propertyKey="15">
{kf_curve({f: L_k[f][3] for f in L_k}, {6: "linear"})}
                </KeyedProperty>
            </KeyedObject>
            <!-- Heel-Strike(-0.30) -> Flat(0) -> Heel-Peel(+0.22 -> +0.42) -> Swing Foot Roll (Far R Boot + Bare) -->
            <KeyedObject objectId="0:872">
                <KeyedProperty propertyKey="15">
{kf_curve({f: R_k[f][2] for f in R_k}, {30: "linear"})}
                </KeyedProperty>
            </KeyedObject>
            <KeyedObject objectId="0:873">
                <KeyedProperty propertyKey="15">
{kf_curve({f: R_k[f][2] for f in R_k}, {30: "linear"})}
                </KeyedProperty>
            </KeyedObject>
            <!-- Soft-Mesh Bare Toe Counter-Bend on Far R -->
            <KeyedObject objectId="0:883">
                <KeyedProperty propertyKey="15">
{kf_curve({f: R_k[f][3] for f in R_k}, {30: "linear"})}
                </KeyedProperty>
            </KeyedObject>
            <!-- Opposite Arm Swings (Calm, Natural Toddler Pendulum) -->
            <KeyedObject objectId="0:222">
                <KeyedProperty propertyKey="13">
                    <KeyFrameDouble value="256" interpolationType="cubic" frame="0"><CubicEaseInterpolator x1="0.42" y1="0" x2="0.58" y2="1"/></KeyFrameDouble>
                    <KeyFrameDouble value="304" interpolationType="cubic" frame="24"><CubicEaseInterpolator x1="0.42" y1="0" x2="0.58" y2="1"/></KeyFrameDouble>
                    <KeyFrameDouble value="256" interpolationType="linear" frame="48"/>
                </KeyedProperty>
                <KeyedProperty propertyKey="14">
                    <KeyFrameDouble value="508" interpolationType="cubic" frame="0"><CubicEaseInterpolator x1="0.42" y1="0" x2="0.58" y2="1"/></KeyFrameDouble>
                    <KeyFrameDouble value="518" interpolationType="cubic" frame="12"><CubicEaseInterpolator x1="0.42" y1="0" x2="0.58" y2="1"/></KeyFrameDouble>
                    <KeyFrameDouble value="504" interpolationType="cubic" frame="24"><CubicEaseInterpolator x1="0.42" y1="0" x2="0.58" y2="1"/></KeyFrameDouble>
                    <KeyFrameDouble value="518" interpolationType="cubic" frame="36"><CubicEaseInterpolator x1="0.42" y1="0" x2="0.58" y2="1"/></KeyFrameDouble>
                    <KeyFrameDouble value="508" interpolationType="linear" frame="48"/>
                </KeyedProperty>
            </KeyedObject>
            <KeyedObject objectId="0:223">
                <KeyedProperty propertyKey="13">
                    <KeyFrameDouble value="466" interpolationType="cubic" frame="0"><CubicEaseInterpolator x1="0.42" y1="0" x2="0.58" y2="1"/></KeyFrameDouble>
                    <KeyFrameDouble value="418" interpolationType="cubic" frame="24"><CubicEaseInterpolator x1="0.42" y1="0" x2="0.58" y2="1"/></KeyFrameDouble>
                    <KeyFrameDouble value="466" interpolationType="linear" frame="48"/>
                </KeyedProperty>
                <KeyedProperty propertyKey="14">
                    <KeyFrameDouble value="504" interpolationType="cubic" frame="0"><CubicEaseInterpolator x1="0.42" y1="0" x2="0.58" y2="1"/></KeyFrameDouble>
                    <KeyFrameDouble value="518" interpolationType="cubic" frame="12"><CubicEaseInterpolator x1="0.42" y1="0" x2="0.58" y2="1"/></KeyFrameDouble>
                    <KeyFrameDouble value="508" interpolationType="cubic" frame="24"><CubicEaseInterpolator x1="0.42" y1="0" x2="0.58" y2="1"/></KeyFrameDouble>
                    <KeyFrameDouble value="518" interpolationType="cubic" frame="36"><CubicEaseInterpolator x1="0.42" y1="0" x2="0.58" y2="1"/></KeyFrameDouble>
                    <KeyFrameDouble value="504" interpolationType="linear" frame="48"/>
                </KeyedProperty>
            </KeyedObject>
            <KeyedObject objectId="0:269"><KeyedProperty propertyKey="296"><KeyFrameId value="0:270" frame="0"/></KeyedProperty></KeyedObject>
            <KeyedObject objectId="0:289"><KeyedProperty propertyKey="296"><KeyFrameId value="0:290" frame="0"/></KeyedProperty></KeyedObject>
            <KeyedObject objectId="0:296"><KeyedProperty propertyKey="18"><KeyFrameDouble value="0" frame="0"/></KeyedProperty></KeyedObject>
            <KeyedObject objectId="0:297"><KeyedProperty propertyKey="18"><KeyFrameDouble value="0" frame="0"/></KeyedProperty></KeyedObject>
        </LinearAnimation>'''

pat_iw = re.compile(
    r'        <!-- 0: IDLE STAND.*?        <!-- 2: REACH & GRAB',
    re.S
)
rml_new, n2 = pat_iw.subn(new_idle_walk + "\n\n        <!-- 2: REACH & GRAB", rml_new)
assert n2 == 1, f"Expected 1 idle+walk replacement, got {n2}"

# Also reset FootLToeBone (0:881) & FootRToeBone (0:883) to 0 in reach_grab and wave_happy!
rml_new = rml_new.replace(
    '<KeyedObject objectId="0:873"><KeyedProperty propertyKey="15"><KeyFrameDouble value="0" frame="0"/></KeyedProperty></KeyedObject>',
    '<KeyedObject objectId="0:873"><KeyedProperty propertyKey="15"><KeyFrameDouble value="0" frame="0"/></KeyedProperty></KeyedObject>\n            <KeyedObject objectId="0:881"><KeyedProperty propertyKey="15"><KeyFrameDouble value="0" frame="0"/></KeyedProperty></KeyedObject>\n            <KeyedObject objectId="0:883"><KeyedProperty propertyKey="15"><KeyFrameDouble value="0" frame="0"/></KeyedProperty></KeyedObject>'
)

with open("scene.rml", "w") as f:
    f.write(rml_new)
print("Successfully updated scene.rml with 39-vertex knees, 2-bone flexing bare feet, aligned rigid boots, non-crossing lanes, and idle weight shift!")
