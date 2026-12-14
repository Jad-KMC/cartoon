#!/usr/bin/env python3
"""
Baby Duck v3.0 — Explorer Bandana (#3) & Canvas Satchel (#10) Production Rive Soft-Mesh Rig.
Upgrades from v2.2:
  1. +10% wider soulful eyes (`assets/eyes_*.png`), lower beak (`y=-1`), and +16px higher head/neck
     (`TORSO_LEN=140`) showing nearly double the fluffy yellow neck!
  2. Bare fluffy pear-shaped duckling torso (`torso_naked_34.png`) with ZERO hip/leg obstruction:
     full articulated 2-bone orange legs, bending knees, and wagging yellow tail move 100% freely!
  3. Toggleable 3D Front/Back Split Outfits (`outfitId` in `DuckRigVM`):
     - 0: #3 + #10 Combined (Rust-Red Knit Bandana + Tan Canvas Explorer Satchel)
     - 1: #3 Only (Rust-Red Knit Bandana Only — cozy minimalist look)
     - 2: #10 Only (Tan Canvas Explorer Satchel Only — woodland explorer look)
  4. Anatomically accurate Walk wings (`WingRIK` & `WingLIK` both `invertDirection=true`),
     Bouncy Hop, Feathered Wing-Mitten Blue Block Grab, and Spread-Wing Flap/Fly!
"""
import math

OUT_RML = "/home/antigravity/koala-duck-studio/rive-projects/duck/scene.rml"
TRI_BYTES = "AAEQABAPAQIDAQMQDxARDxEOEAMEEAQRDhESDhINEQQFEQUSDRITDRMMEgUGEgYTDBMUDBQLEwYHEwcUCxQJCwkKFAcIFAgJ"


def bone_world_tendon(wx, wy, wrot, bone_id, name):
    c = math.cos(wrot)
    s = math.sin(wrot)
    return (
        f'<Tendon xx="{c:.6f}" xy="{s:.6f}" yx="{-s:.6f}" yy="{c:.6f}" '
        f'tx="{wx:.2f}" ty="{wy:.2f}" boneId="{bone_id}" name="{name}"/>'
    )


def pack_weight(w1_frac):
    w1 = max(0, min(255, int(round(w1_frac * 255))))
    w2 = 255 - w1
    if w2 == 0:
        return 'values="255" indices="1"'
    if w1 == 0:
        return 'values="255" indices="2"'
    return f'values="{w1 + w2 * 256}" indices="513"'


def make_21v_mesh(mesh_name, mesh_id, half_w, half_h, skin_tx, skin_ty, skin_name,
                  sh_wx, sh_wy, el_wx, el_wy, tip_wx, tip_wy, b1_id, b2_id,
                  weight_table=None):
    b1_wrot = math.atan2(el_wy - sh_wy, el_wx - sh_wx)
    b2_wrot = math.atan2(tip_wy - el_wy, tip_wx - el_wx)
    table = weight_table if weight_table is not None else [1.0, 1.0, 0.85, 0.50, 0.15, 0.0, 0.0]

    ys = [-half_h + (2.0 * half_h * i / 6.0) for i in range(7)]
    vs = [0.0, 0.1667, 0.3333, 0.5000, 0.6667, 0.8333, 1.0]

    contour = [
        (-half_w, ys[0], 0.0, vs[0], 0),
        (0.0,     ys[0], 0.5, vs[0], 0),
        (half_w,  ys[0], 1.0, vs[0], 0),
        (half_w,  ys[1], 1.0, vs[1], 1),
        (half_w,  ys[2], 1.0, vs[2], 2),
        (half_w,  ys[3], 1.0, vs[3], 3),
        (half_w,  ys[4], 1.0, vs[4], 4),
        (half_w,  ys[5], 1.0, vs[5], 5),
        (half_w,  ys[6], 1.0, vs[6], 6),
        (0.0,     ys[6], 0.5, vs[6], 6),
        (-half_w, ys[6], 0.0, vs[6], 6),
        (-half_w, ys[5], 0.0, vs[5], 5),
        (-half_w, ys[4], 0.0, vs[4], 4),
        (-half_w, ys[3], 0.0, vs[3], 3),
        (-half_w, ys[2], 0.0, vs[2], 2),
        (-half_w, ys[1], 0.0, vs[1], 1),
    ]
    interior = [(0.0, ys[i], 0.5, vs[i], i) for i in range(1, 6)]

    lines = [f'<Mesh triangleIndexBytes="{TRI_BYTES}" name="{mesh_name}" id="{mesh_id}">']
    for x, y, u, v, r_idx in contour:
        lines.append(f'    <ContourMeshVertex x="{x:.2f}" y="{y:.2f}" u="{u:.4g}" v="{v:.4g}"><Weight {pack_weight(table[r_idx])}/></ContourMeshVertex>')
    for x, y, u, v, r_idx in interior:
        lines.append(f'    <MeshVertex x="{x:.2f}" y="{y:.2f}" u="{u:.4g}" v="{v:.4g}"><Weight {pack_weight(table[r_idx])}/></MeshVertex>')
    lines.append(f'    <Skin tx="{skin_tx:.2f}" ty="{skin_ty:.2f}" name="{skin_name}">')
    lines.append(f'        {bone_world_tendon(sh_wx, sh_wy, b1_wrot, b1_id, skin_name + "T1")}')
    lines.append(f'        {bone_world_tendon(el_wx, el_wy, b2_wrot, b2_id, skin_name + "T2")}')
    lines.append('    </Skin>')
    lines.append('</Mesh>')
    return "\n".join(lines)


def kf_double(frame, value, cubic=True):
    if cubic:
        return (
            f'<KeyFrameDouble frame="{frame}" interpolationType="cubic" value="{value}">'
            f'<CubicEaseInterpolator x1="0.42" y1="0" x2="0.58" y2="1"/>'
            f'</KeyFrameDouble>'
        )
    return f'<KeyFrameDouble frame="{frame}" interpolationType="hold" value="{value}"/>'


def kf_id(frame, value):
    return f'<KeyFrameId frame="{frame}" value="{value}"/>'


def keyed_obj(obj_id, prop_tracks):
    out = [f'            <KeyedObject objectId="{obj_id}">']
    for pk, kfs in prop_tracks:
        out.append(f'                <KeyedProperty propertyKey="{pk}">')
        for kf in kfs:
            out.append(f'                    {kf}')
        out.append('                </KeyedProperty>')
    out.append('            </KeyedObject>')
    return "\n".join(out)


def build_rml():
    # ==================== SKELETON GEOMETRY (720x720, GROUND Y=656) ====================
    PELVIS_X, PELVIS_Y = 356.0, 504.0
    PELVIS_LEN = 74.0
    TORSO_Y = PELVIS_Y - PELVIS_LEN  # 430.0
    TORSO_LEN = 140.0

    # AVIAN 2-BONE BIRD LEGS (Claude's 6-point biomechanical anatomy):
    # - Hip pivots raised 1/3 up INSIDE yellow belly fluff & shifted forward under center of mass (316/476, 382/482)
    # - Hidden upper thigh (72px) tucked behind belly fluff + visible orange tarsus/shin (74px) below backward-bending bird-heel (hock)!
    # - Total leg length = 146px (> 139.4px standing distance -> natural micro-bend & zero stretching!)
    # - Zero-overlap 3/4-left foot stance: far ankle (306, 615), near ankle (392, 621) at scale 0.56!
    HIP_L_X, HIP_L_Y = 316.0, 476.0
    HIP_R_X, HIP_R_Y = 382.0, 482.0
    LEG_L_X, ANKLE_L_Y = 310.0, 615.0
    LEG_R_X, ANKLE_R_Y = 398.0, 621.0
    THIGH_LEN = 72.0
    SHIN_LEN = 74.0
    KNEE_L_Y = HIP_L_Y + THIGH_LEN   # 548.0 (bird-heel/hock right at lower belly edge!)
    KNEE_R_Y = HIP_R_Y + THIGH_LEN   # 554.0

    # Exact sub-pixel bind-pose alignment for leg_left_v4.png (92x230) & leg_right_v4.png (92x232) at scale 0.6316
    # Bind bones hang straight down from HIP_X to HIP_X, HIP_Y + 146 (622 / 628) so Skin Tendons match mesh pixels cleanly!
    BIND_ANKLE_L_Y = HIP_L_Y + THIGH_LEN + SHIN_LEN  # 622.0
    BIND_ANKLE_R_Y = HIP_R_Y + THIGH_LEN + SHIN_LEN  # 628.0
    LEG_L_IMG_X = HIP_L_X + 2.84
    LEG_R_IMG_X = HIP_R_X - 2.21
    LEG_L_IMG_Y = BIND_ANKLE_L_Y - 63.79  # 558.21
    LEG_R_IMG_Y = BIND_ANKLE_R_Y - 64.42  # 563.58

    # Fluffy yellow tail right behind pear-shaped duckling bottom
    TAIL_WX, TAIL_WY, TAIL_WROT = 424.0, 496.0, -0.40
    TAIL_LX = -(TAIL_WY - PELVIS_Y)
    TAIL_LY = (TAIL_WX - PELVIS_X)
    TAIL_LROT = TAIL_WROT + math.pi / 2

    # Wings seated cleanly on fluffy duckling shoulders
    SH_R_WX, SH_R_WY = 414.0, 396.0
    EL_R_WX, EL_R_WY = 428.0, 456.0
    TP_R_WX, TP_R_WY = 422.0, 516.0
    UW_R_LEN = math.hypot(EL_R_WX - SH_R_WX, EL_R_WY - SH_R_WY)
    FW_R_LEN = math.hypot(TP_R_WX - EL_R_WX, TP_R_WY - EL_R_WY)
    UW_R_WROT = math.atan2(EL_R_WY - SH_R_WY, EL_R_WX - SH_R_WX)
    FW_R_WROT = math.atan2(TP_R_WY - EL_R_WY, TP_R_WX - EL_R_WX)
    UW_R_LX = -(SH_R_WY - TORSO_Y)
    UW_R_LY = (SH_R_WX - PELVIS_X)
    UW_R_LROT = UW_R_WROT + math.pi / 2
    FW_R_LROT = FW_R_WROT - UW_R_WROT

    SH_L_WX, SH_L_WY = 288.0, 396.0
    EL_L_WX, EL_L_WY = 274.0, 454.0
    TP_L_WX, TP_L_WY = 274.0, 512.0
    UW_L_LEN = math.hypot(EL_L_WX - SH_L_WX, EL_L_WY - SH_L_WY)
    FW_L_LEN = math.hypot(TP_L_WX - EL_L_WX, TP_L_WY - EL_L_WY)
    UW_L_WROT = math.atan2(EL_L_WY - SH_L_WY, EL_L_WX - SH_L_WX)
    FW_L_WROT = math.atan2(TP_L_WY - EL_L_WY, TP_L_WX - EL_L_WX)
    UW_L_LX = -(SH_L_WY - TORSO_Y)
    UW_L_LY = (SH_L_WX - PELVIS_X)
    UW_L_LROT = UW_L_WROT + math.pi / 2
    FW_L_LROT = FW_L_WROT - UW_L_WROT

    GRAB_LX = -(SH_R_WY - TORSO_Y)
    GRAB_LY = (SH_R_WX - PELVIS_X)
    GRAB_LROT = math.pi / 2

    wing_r_mesh = make_21v_mesh(
        "WingRMesh", "0:311", 47.88, 85.88, 422.0, 458.0, "WingRSkin",
        SH_R_WX, SH_R_WY, EL_R_WX, EL_R_WY, TP_R_WX, TP_R_WY, "0:260", "0:261"
    )
    wing_l_mesh = make_21v_mesh(
        "WingLMesh", "0:391", 47.12, 82.08, 278.0, 458.0, "WingLSkin",
        SH_L_WX, SH_L_WY, EL_L_WX, EL_L_WY, TP_L_WX, TP_L_WY, "0:270", "0:271"
    )
    # Bird-leg weight profile: hidden upper thigh (rows 0..2), smooth backward-bending bird-heel at row 3 (y=548/554), rigid orange tarsus rows 4..6!
    leg_bird_weights = [1.0, 1.0, 0.86, 0.48, 0.10, 0.0, 0.0]
    leg_r_mesh = make_21v_mesh(
        "LegRMesh", "0:361", 29.05, 73.26, LEG_R_IMG_X, LEG_R_IMG_Y, "LegRSkin",
        HIP_R_X, HIP_R_Y, HIP_R_X, KNEE_R_Y, HIP_R_X, BIND_ANKLE_R_Y, "0:250", "0:251",
        weight_table=leg_bird_weights
    )
    leg_l_mesh = make_21v_mesh(
        "LegLMesh", "0:371", 29.05, 72.63, LEG_L_IMG_X, LEG_L_IMG_Y, "LegLSkin",
        HIP_L_X, HIP_L_Y, HIP_L_X, KNEE_L_Y, HIP_L_X, BIND_ANKLE_L_Y, "0:240", "0:241",
        weight_table=leg_bird_weights
    )

    # ==================== ANIMATION TIMELINES ====================
    # NOTE: PelvisBone (0:230) is a <RootBone>, whose x/y propertyKeys are 90 and 91 (NOT Node 13/14)!
    anim_idle = "\n".join([
        '        <LinearAnimation fps="24" duration="48" loopValue="loop" name="idle_talk" id="0:500">',
        keyed_obj("0:230", [
            ("90", [kf_double(0, 356), kf_double(24, 356), kf_double(48, 356)]),
            ("91", [kf_double(0, 504), kf_double(24, 508), kf_double(48, 504)]),
            ("15", [kf_double(0, -1.5708), kf_double(24, -1.556), kf_double(48, -1.5708)]),
        ]),
        keyed_obj("0:231", [("15", [kf_double(0, 0.0), kf_double(24, 0.02), kf_double(48, 0.0)])]),
        keyed_obj("0:232", [("15", [kf_double(0, 0.0), kf_double(16, -0.04), kf_double(34, 0.03), kf_double(48, 0.0)])]),
        keyed_obj("0:235", [("15", [kf_double(0, TAIL_LROT), kf_double(12, TAIL_LROT + 0.16), kf_double(24, TAIL_LROT - 0.10), kf_double(36, TAIL_LROT + 0.14), kf_double(48, TAIL_LROT)])]),
        keyed_obj("0:265", [("15", [kf_double(0, GRAB_LROT)])]),
        keyed_obj("0:220", [("13", [kf_double(0, LEG_L_X)]), ("14", [kf_double(0, ANKLE_L_Y)])]),
        keyed_obj("0:221", [("13", [kf_double(0, LEG_R_X)]), ("14", [kf_double(0, ANKLE_R_Y)])]),
        keyed_obj("0:222", [
            ("13", [kf_double(0, 274), kf_double(24, 268), kf_double(48, 274)]),
            ("14", [kf_double(0, 512), kf_double(24, 516), kf_double(48, 512)]),
        ]),
        keyed_obj("0:223", [
            ("13", [kf_double(0, 418), kf_double(24, 424), kf_double(48, 418)]),
            ("14", [kf_double(0, 514), kf_double(24, 518), kf_double(48, 514)]),
        ]),
        keyed_obj("0:376", [("296", [kf_id(0, "0:377")])]),
        keyed_obj("0:366", [("296", [kf_id(0, "0:367")])]),
        keyed_obj("0:374", [("172", [kf_double(0, 0.0)])]),
        keyed_obj("0:364", [("172", [kf_double(0, 0.0)])]),
        keyed_obj("0:373", [("16", [kf_double(0, 1.0)]), ("17", [kf_double(0, 1.0)])]),
        keyed_obj("0:363", [("16", [kf_double(0, 1.0)]), ("17", [kf_double(0, 1.0)])]),
        keyed_obj("0:309", [("296", [kf_id(0, "0:310")])]),
        keyed_obj("0:389", [("296", [kf_id(0, "0:390")])]),
        keyed_obj("0:301", [("18", [kf_double(0, 0.0, cubic=False)])]),
        keyed_obj("0:399", [("16", [kf_double(0, 1.0)]), ("17", [kf_double(0, 1.0)]), ("18", [kf_double(0, 1.0)])]),
        '        </LinearAnimation>',
    ])

    anim_walk = "\n".join([
        '        <LinearAnimation fps="24" duration="24" loopValue="loop" name="waddle_walk" id="0:501">',
        keyed_obj("0:230", [
            ("90", [kf_double(0, 350), kf_double(6, 356), kf_double(12, 362), kf_double(18, 356), kf_double(24, 350)]),
            ("91", [kf_double(0, 512), kf_double(6, 504), kf_double(12, 512), kf_double(18, 504), kf_double(24, 512)]),
            ("15", [kf_double(0, -1.62), kf_double(6, -1.57), kf_double(12, -1.52), kf_double(18, -1.57), kf_double(24, -1.62)]),
        ]),
        keyed_obj("0:231", [("15", [kf_double(0, -0.06), kf_double(6, -0.02), kf_double(12, 0.06), kf_double(18, 0.02), kf_double(24, -0.06)])]),
        keyed_obj("0:232", [("15", [kf_double(0, 0.08), kf_double(6, 0.02), kf_double(12, -0.08), kf_double(18, -0.02), kf_double(24, 0.08)])]),
        keyed_obj("0:235", [("15", [kf_double(0, TAIL_LROT + 0.24), kf_double(6, TAIL_LROT - 0.06), kf_double(12, TAIL_LROT - 0.24), kf_double(18, TAIL_LROT + 0.06), kf_double(24, TAIL_LROT + 0.24)])]),
        keyed_obj("0:265", [("15", [kf_double(0, GRAB_LROT)])]),
        # Walk strides cleanly staggered around LEG_L_X=304 (ANKLE_L_Y=615) & LEG_R_X=394 (ANKLE_R_Y=621)
        keyed_obj("0:220", [
            ("13", [kf_double(0, 276), kf_double(6, 304), kf_double(12, 332), kf_double(18, 302), kf_double(24, 276)]),
            ("14", [kf_double(0, ANKLE_L_Y), kf_double(6, ANKLE_L_Y), kf_double(12, ANKLE_L_Y), kf_double(18, ANKLE_L_Y - 36), kf_double(24, ANKLE_L_Y)]),
        ]),
        keyed_obj("0:221", [
            ("13", [kf_double(0, 422), kf_double(6, 394), kf_double(12, 366), kf_double(18, 396), kf_double(24, 422)]),
            ("14", [kf_double(0, ANKLE_R_Y), kf_double(6, ANKLE_R_Y - 36), kf_double(12, ANKLE_R_Y), kf_double(18, ANKLE_R_Y), kf_double(24, ANKLE_R_Y)]),
        ]),
        keyed_obj("0:376", [("296", [kf_id(0, "0:377"), kf_id(15, "0:378"), kf_id(22, "0:377")])]),
        keyed_obj("0:366", [("296", [kf_id(0, "0:367"), kf_id(3, "0:368"), kf_id(10, "0:367")])]),
        keyed_obj("0:374", [("172", [kf_double(0, 0.0), kf_double(14, 0.0), kf_double(18, 0.55), kf_double(22, 0.0), kf_double(24, 0.0)])]),
        keyed_obj("0:364", [("172", [kf_double(0, 0.0), kf_double(2, 0.0), kf_double(6, 0.55), kf_double(10, 0.0), kf_double(24, 0.0)])]),
        keyed_obj("0:373", [("16", [kf_double(0, 1.0)]), ("17", [kf_double(0, 1.0)])]),
        keyed_obj("0:363", [("16", [kf_double(0, 1.0)]), ("17", [kf_double(0, 1.0)])]),
        keyed_obj("0:222", [
            ("13", [kf_double(0, 282), kf_double(6, 264), kf_double(12, 238), kf_double(18, 264), kf_double(24, 282)]),
            ("14", [kf_double(0, 510), kf_double(6, 514), kf_double(12, 498), kf_double(18, 514), kf_double(24, 510)]),
        ]),
        keyed_obj("0:223", [
            ("13", [kf_double(0, 382), kf_double(6, 416), kf_double(12, 440), kf_double(18, 416), kf_double(24, 382)]),
            ("14", [kf_double(0, 498), kf_double(6, 516), kf_double(12, 510), kf_double(18, 516), kf_double(24, 498)]),
        ]),
        keyed_obj("0:309", [("296", [kf_id(0, "0:310")])]),
        keyed_obj("0:389", [("296", [kf_id(0, "0:390")])]),
        keyed_obj("0:301", [("18", [kf_double(0, 0.0, cubic=False)])]),
        keyed_obj("0:399", [
            ("16", [kf_double(0, 1.05), kf_double(6, 0.94), kf_double(12, 1.05), kf_double(18, 0.94), kf_double(24, 1.05)]),
            ("17", [kf_double(0, 1.0), kf_double(24, 1.0)]),
            ("18", [kf_double(0, 1.0)]),
        ]),
        '        </LinearAnimation>',
    ])

    anim_hop = "\n".join([
        '        <LinearAnimation fps="24" duration="32" loopValue="loop" name="bouncy_hop" id="0:502">',
        # 32-frame Avian Long-Jump Hop (Hidden Thigh + Backward Bird-Heel + Held Airborne Tuck + Pre-Landing Extension):
        # f0: Neutral standing
        # f6..f8: CROUCH — Pelvis drops +46px (Y=550), hidden thigh rotates & bird-heel folds BACKWARD toward tail, feet stay FLAT planted, arms FORWARD!
        # f11: STRAIGHT-LEG TIPTOE PUSH-OFF — legs extend straight (dist~144px), body lifts above neutral (Y=488), up on bent toes!
        # f14..f17: AIRBORNE TUCK — whole body high in air (Y=426), legs FOLD UP UNDER BELLY with feet TRAILING BACK (+42px), arms FORWARD & HIGHER!
        # f19: PRE-LANDING EXTENSION — legs reach forward-down toward floor BEFORE touchdown!
        # f21: TOE-FIRST CONTACT under center of mass (Y=488, bent toes on floor)
        # f22..f25: FLAT SLAP + BACKWARD-HEEL ABSORPTION SQUAT (Y=546, feet flat, knees/heels fold backward)
        # f32: Neutral recovery
        keyed_obj("0:230", [
            ("90", [kf_double(0, 356), kf_double(6, 368), kf_double(8, 368), kf_double(11, 346), kf_double(15, 336), kf_double(17, 336), kf_double(19, 342), kf_double(21, 348), kf_double(24, 364), kf_double(32, 356)]),
            ("91", [kf_double(0, 504), kf_double(6, 548), kf_double(8, 550), kf_double(11, 488), kf_double(15, 426), kf_double(17, 428), kf_double(19, 464), kf_double(21, 488), kf_double(24, 546), kf_double(32, 504)]),
            ("15", [kf_double(0, -1.5708), kf_double(6, -1.72), kf_double(8, -1.73), kf_double(11, -1.67), kf_double(15, -1.62), kf_double(17, -1.62), kf_double(19, -1.60), kf_double(21, -1.60), kf_double(24, -1.71), kf_double(32, -1.5708)]),
        ]),
        keyed_obj("0:231", [
            ("15", [kf_double(0, 0.0), kf_double(6, -0.09), kf_double(8, -0.10), kf_double(11, -0.05), kf_double(15, -0.02), kf_double(17, -0.02), kf_double(21, -0.02), kf_double(24, -0.09), kf_double(32, 0.0)]),
        ]),
        keyed_obj("0:232", [
            ("15", [kf_double(0, 0.0), kf_double(6, 0.22), kf_double(8, 0.23), kf_double(11, 0.14), kf_double(15, 0.08), kf_double(17, 0.08), kf_double(21, 0.06), kf_double(24, 0.20), kf_double(32, 0.0)]),
        ]),
        keyed_obj("0:235", [
            ("15", [kf_double(0, TAIL_LROT), kf_double(6, TAIL_LROT - 0.22), kf_double(8, TAIL_LROT - 0.24), kf_double(11, TAIL_LROT + 0.14), kf_double(15, TAIL_LROT + 0.34), kf_double(17, TAIL_LROT + 0.32), kf_double(21, TAIL_LROT + 0.12), kf_double(24, TAIL_LROT - 0.24), kf_double(32, TAIL_LROT)]),
        ]),
        keyed_obj("0:265", [("15", [kf_double(0, GRAB_LROT)])]),
        # FEET: Planted FLAT (f0..f9) -> Tiptoe push-off (f11) -> FOLDED HIGH & TRAILING BACK IN AIR (f14..f17!)
        #       -> Pre-landing forward-down extension (f19) -> Tiptoe contact under CoM (f21) -> Flat slap & absorb (f22..f32)!
        keyed_obj("0:220", [
            ("13", [kf_double(0, LEG_L_X), kf_double(9, LEG_L_X), kf_double(11, 318), kf_double(14, 344), kf_double(17, 346), kf_double(19, 308), kf_double(21, LEG_L_X), kf_double(22, LEG_L_X), kf_double(32, LEG_L_X)]),
            ("14", [kf_double(0, ANKLE_L_Y), kf_double(9, ANKLE_L_Y), kf_double(11, ANKLE_L_Y - 10), kf_double(14, 496), kf_double(17, 500), kf_double(19, 576), kf_double(21, ANKLE_L_Y - 9), kf_double(22, ANKLE_L_Y), kf_double(32, ANKLE_L_Y)]),
        ]),
        keyed_obj("0:221", [
            ("13", [kf_double(0, LEG_R_X), kf_double(9, LEG_R_X), kf_double(11, 408), kf_double(14, 420), kf_double(17, 422), kf_double(19, 396), kf_double(21, LEG_R_X), kf_double(22, LEG_R_X), kf_double(32, LEG_R_X)]),
            ("14", [kf_double(0, ANKLE_R_Y), kf_double(9, ANKLE_R_Y), kf_double(11, ANKLE_R_Y - 10), kf_double(14, 502), kf_double(17, 506), kf_double(19, 582), kf_double(21, ANKLE_R_Y - 9), kf_double(22, ANKLE_R_Y), kf_double(32, ANKLE_R_Y)]),
        ]),
        keyed_obj("0:376", [("296", [kf_id(0, "0:377"), kf_id(10, "0:379"), kf_id(12, "0:378"), kf_id(20, "0:379"), kf_id(22, "0:377")])]),
        keyed_obj("0:366", [("296", [kf_id(0, "0:367"), kf_id(10, "0:369"), kf_id(12, "0:368"), kf_id(20, "0:369"), kf_id(22, "0:367")])]),
        keyed_obj("0:374", [("172", [kf_double(0, 0.0), kf_double(11, 0.0), kf_double(14, 0.85), kf_double(18, 0.85), kf_double(20, 0.0), kf_double(32, 0.0)])]),
        keyed_obj("0:364", [("172", [kf_double(0, 0.0), kf_double(11, 0.0), kf_double(14, 0.85), kf_double(18, 0.85), kf_double(20, 0.0), kf_double(32, 0.0)])]),
        keyed_obj("0:373", [
            ("16", [kf_double(0, 1.0), kf_double(20, 1.0), kf_double(21, 1.05), kf_double(22, 1.10), kf_double(24, 1.05), kf_double(28, 1.0), kf_double(32, 1.0)]),
            ("17", [kf_double(0, 1.0), kf_double(20, 1.0), kf_double(21, 0.95), kf_double(22, 0.89), kf_double(24, 0.95), kf_double(28, 1.0), kf_double(32, 1.0)]),
        ]),
        keyed_obj("0:363", [
            ("16", [kf_double(0, 1.0), kf_double(20, 1.0), kf_double(21, 1.05), kf_double(22, 1.10), kf_double(24, 1.05), kf_double(28, 1.0), kf_double(32, 1.0)]),
            ("17", [kf_double(0, 1.0), kf_double(20, 1.0), kf_double(21, 0.95), kf_double(22, 0.89), kf_double(24, 0.95), kf_double(28, 1.0), kf_double(32, 1.0)]),
        ]),
        keyed_obj("0:222", [
            ("13", [kf_double(0, 274), kf_double(6, 214), kf_double(8, 212), kf_double(11, 188), kf_double(15, 166), kf_double(17, 166), kf_double(21, 202), kf_double(24, 224), kf_double(32, 274)]),
            ("14", [kf_double(0, 512), kf_double(6, 490), kf_double(8, 492), kf_double(11, 412), kf_double(15, 304), kf_double(17, 306), kf_double(21, 424), kf_double(24, 496), kf_double(32, 512)]),
        ]),
        keyed_obj("0:223", [
            ("13", [kf_double(0, 418), kf_double(6, 334), kf_double(8, 332), kf_double(11, 302), kf_double(15, 280), kf_double(17, 280), kf_double(21, 316), kf_double(24, 344), kf_double(32, 418)]),
            ("14", [kf_double(0, 514), kf_double(6, 492), kf_double(8, 494), kf_double(11, 412), kf_double(15, 306), kf_double(17, 308), kf_double(21, 426), kf_double(24, 498), kf_double(32, 514)]),
        ]),
        keyed_obj("0:309", [("296", [kf_id(0, "0:310")])]),
        keyed_obj("0:389", [("296", [kf_id(0, "0:390")])]),
        keyed_obj("0:301", [("18", [kf_double(0, 0.0, cubic=False)])]),
        keyed_obj("0:399", [
            ("16", [kf_double(0, 1.0), kf_double(6, 1.18), kf_double(8, 1.18), kf_double(11, 0.90), kf_double(15, 0.56), kf_double(17, 0.56), kf_double(21, 0.94), kf_double(23, 1.28), kf_double(25, 1.20), kf_double(32, 1.0)]),
            ("17", [kf_double(0, 1.0), kf_double(6, 1.10), kf_double(8, 1.10), kf_double(11, 0.90), kf_double(15, 0.56), kf_double(17, 0.56), kf_double(21, 0.94), kf_double(23, 1.18), kf_double(25, 1.12), kf_double(32, 1.0)]),
            ("18", [kf_double(0, 1.0), kf_double(6, 1.0), kf_double(8, 1.0), kf_double(11, 0.84), kf_double(15, 0.34), kf_double(17, 0.34), kf_double(21, 0.90), kf_double(23, 1.0), kf_double(25, 1.0), kf_double(32, 1.0)]),
        ]),
        '        </LinearAnimation>',
    ])

    anim_grab = "\n".join([
        '        <LinearAnimation fps="24" duration="48" loopValue="loop" name="grab_block" id="0:503">',
        keyed_obj("0:230", [
            ("90", [kf_double(0, 356), kf_double(10, 350), kf_double(24, 356), kf_double(36, 354), kf_double(48, 356)]),
            ("91", [kf_double(0, 506), kf_double(10, 522), kf_double(24, 504), kf_double(36, 505), kf_double(48, 506)]),
            ("15", [kf_double(0, -1.5708), kf_double(10, -1.64), kf_double(24, -1.54), kf_double(36, -1.5708), kf_double(48, -1.5708)]),
        ]),
        keyed_obj("0:231", [("15", [kf_double(0, 0.0), kf_double(10, -0.07), kf_double(24, 0.03), kf_double(36, 0.0), kf_double(48, 0.0)])]),
        keyed_obj("0:232", [("15", [kf_double(0, 0.0), kf_double(10, 0.10), kf_double(24, -0.05), kf_double(36, 0.03), kf_double(48, 0.0)])]),
        keyed_obj("0:235", [("15", [kf_double(0, TAIL_LROT), kf_double(12, TAIL_LROT + 0.18), kf_double(20, TAIL_LROT - 0.16), kf_double(28, TAIL_LROT + 0.24), kf_double(36, TAIL_LROT - 0.12), kf_double(48, TAIL_LROT)])]),
        keyed_obj("0:265", [
            ("15", [kf_double(0, GRAB_LROT - 0.12), kf_double(10, GRAB_LROT - 0.28), kf_double(24, GRAB_LROT + 0.20), kf_double(36, GRAB_LROT + 0.12), kf_double(48, GRAB_LROT - 0.12)]),
        ]),
        keyed_obj("0:220", [("13", [kf_double(0, LEG_L_X)]), ("14", [kf_double(0, ANKLE_L_Y)])]),
        keyed_obj("0:221", [("13", [kf_double(0, LEG_R_X)]), ("14", [kf_double(0, ANKLE_R_Y)])]),
        keyed_obj("0:222", [
            ("13", [kf_double(0, 250), kf_double(10, 244), kf_double(24, 232), kf_double(36, 236), kf_double(48, 250)]),
            ("14", [kf_double(0, 480), kf_double(10, 502), kf_double(24, 428), kf_double(36, 438), kf_double(48, 480)]),
        ]),
        keyed_obj("0:223", [("13", [kf_double(0, 418)]), ("14", [kf_double(0, 514)])]),
        keyed_obj("0:376", [("296", [kf_id(0, "0:377")])]),
        keyed_obj("0:366", [("296", [kf_id(0, "0:367")])]),
        keyed_obj("0:374", [("172", [kf_double(0, 0.0)])]),
        keyed_obj("0:364", [("172", [kf_double(0, 0.0)])]),
        keyed_obj("0:373", [("16", [kf_double(0, 1.0)]), ("17", [kf_double(0, 1.0)])]),
        keyed_obj("0:363", [("16", [kf_double(0, 1.0)]), ("17", [kf_double(0, 1.0)])]),
        keyed_obj("0:309", [("296", [kf_id(0, "0:314")])]),
        keyed_obj("0:389", [("296", [kf_id(0, "0:390")])]),
        keyed_obj("0:301", [("18", [kf_double(0, 1.0, cubic=False)])]),
        keyed_obj("0:399", [("16", [kf_double(0, 1.04)]), ("17", [kf_double(0, 1.0)]), ("18", [kf_double(0, 1.0)])]),
        '        </LinearAnimation>',
    ])

    anim_fly = "\n".join([
        '        <LinearAnimation fps="24" duration="16" loopValue="loop" name="flap_fly" id="0:504">',
        keyed_obj("0:230", [
            ("90", [kf_double(0, 356), kf_double(8, 352), kf_double(16, 356)]),
            ("91", [kf_double(0, 456), kf_double(8, 434), kf_double(16, 456)]),
            ("15", [kf_double(0, -1.64), kf_double(8, -1.58), kf_double(16, -1.64)]),
        ]),
        keyed_obj("0:231", [("15", [kf_double(0, -0.05), kf_double(8, 0.03), kf_double(16, -0.05)])]),
        keyed_obj("0:232", [("15", [kf_double(0, 0.06), kf_double(8, -0.04), kf_double(16, 0.06)])]),
        keyed_obj("0:235", [("15", [kf_double(0, TAIL_LROT + 0.30), kf_double(8, TAIL_LROT + 0.05), kf_double(16, TAIL_LROT + 0.30)])]),
        keyed_obj("0:265", [("15", [kf_double(0, GRAB_LROT)])]),
        keyed_obj("0:220", [
            ("13", [kf_double(0, 314), kf_double(8, 310), kf_double(16, 314)]),
            ("14", [kf_double(0, 558), kf_double(8, 536), kf_double(16, 558)]),
        ]),
        keyed_obj("0:221", [
            ("13", [kf_double(0, 408), kf_double(8, 404), kf_double(16, 408)]),
            ("14", [kf_double(0, 564), kf_double(8, 542), kf_double(16, 564)]),
        ]),
        keyed_obj("0:376", [("296", [kf_id(0, "0:378")])]),
        keyed_obj("0:366", [("296", [kf_id(0, "0:368")])]),
        keyed_obj("0:374", [("172", [kf_double(0, 0.65)])]),
        keyed_obj("0:364", [("172", [kf_double(0, 0.65)])]),
        keyed_obj("0:373", [("16", [kf_double(0, 1.0)]), ("17", [kf_double(0, 1.0)])]),
        keyed_obj("0:363", [("16", [kf_double(0, 1.0)]), ("17", [kf_double(0, 1.0)])]),
        keyed_obj("0:309", [("296", [kf_id(0, "0:312")])]),
        keyed_obj("0:389", [("296", [kf_id(0, "0:392")])]),
        keyed_obj("0:301", [("18", [kf_double(0, 0.0, cubic=False)])]),
        keyed_obj("0:222", [
            ("13", [kf_double(0, 210), kf_double(8, 224), kf_double(16, 210)]),
            ("14", [kf_double(0, 330), kf_double(8, 430), kf_double(16, 330)]),
        ]),
        keyed_obj("0:223", [
            ("13", [kf_double(0, 500), kf_double(8, 486), kf_double(16, 500)]),
            ("14", [kf_double(0, 330), kf_double(8, 430), kf_double(16, 330)]),
        ]),
        keyed_obj("0:399", [
            ("16", [kf_double(0, 0.64), kf_double(8, 0.56), kf_double(16, 0.64)]),
            ("17", [kf_double(0, 0.64), kf_double(8, 0.56), kf_double(16, 0.64)]),
            ("18", [kf_double(0, 0.42), kf_double(8, 0.34), kf_double(16, 0.42)]),
        ]),
        '        </LinearAnimation>',
    ])

    def solo_anim(anim_id, name, solo_id, target_id):
        return "\n".join([
            f'        <LinearAnimation duration="1" name="{name}" id="{anim_id}">',
            keyed_obj(solo_id, [("296", [kf_id(0, target_id)])]),
            '        </LinearAnimation>',
        ])

    anims_emo = "\n".join([
        solo_anim("0:510", "emo_open", "0:330", "0:331"),
        solo_anim("0:511", "emo_giggle", "0:330", "0:332"),
        solo_anim("0:512", "emo_worried", "0:330", "0:333"),
        solo_anim("0:513", "emo_sleepy", "0:330", "0:334"),
    ])
    anims_beak = "\n".join([
        solo_anim("0:520", "beak_quack", "0:340", "0:341"),
        solo_anim("0:521", "beak_smile", "0:340", "0:342"),
        solo_anim("0:522", "beak_ah", "0:340", "0:343"),
        solo_anim("0:523", "beak_oh", "0:340", "0:344"),
        solo_anim("0:524", "beak_grin", "0:340", "0:345"),
        solo_anim("0:525", "beak_worried", "0:340", "0:346"),
        solo_anim("0:526", "beak_blow", "0:340", "0:347"),
    ])

    # Outfit timelines toggling BandanaFront/Back (0:410 / 0:412) & SatchelFront/Back (0:411 / 0:413) opacities!
    def outfit_anim(anim_id, name, band_op, sat_op):
        return "\n".join([
            f'        <LinearAnimation duration="1" name="{name}" id="{anim_id}">',
            keyed_obj("0:410", [("18", [kf_double(0, band_op, cubic=False)])]),
            keyed_obj("0:412", [("18", [kf_double(0, band_op, cubic=False)])]),
            keyed_obj("0:411", [("18", [kf_double(0, sat_op, cubic=False)])]),
            keyed_obj("0:413", [("18", [kf_double(0, sat_op, cubic=False)])]),
            '        </LinearAnimation>',
        ])

    anims_outfit = "\n".join([
        outfit_anim("0:530", "outfit_both",    1.0, 1.0),  # #3 Red Bandana + #10 Explorer Satchel
        outfit_anim("0:531", "outfit_bandana", 1.0, 0.0),  # #3 Red Bandana Only
        outfit_anim("0:532", "outfit_satchel", 0.0, 1.0),  # #10 Explorer Satchel Only
    ])

    def make_sm_layer(layer_name, vm_prop_id, states, trans_dur=0):
        lines = [
            f'            <StateMachineLayer name="{layer_name}">',
            '                <AnyState x="160" y="-140">',
        ]
        for val, st_id, _ in states:
            dur_attr = f' duration="{trans_dur}"' if trans_dur > 0 else ''
            lines.append(
                f'                    <StateTransition stateToId="{st_id}"{dur_attr}>'
                f'<TransitionViewModelCondition opValue="equal">'
                f'<TransitionPropertyViewModelComparator><BindablePropertyNumber>'
                f'<DataBindContext sourcePathIds="0:40-{vm_prop_id}" propertyKey="636"/>'
                f'</BindablePropertyNumber></TransitionPropertyViewModelComparator>'
                f'<TransitionValueNumberComparator value="{val}"/>'
                f'</TransitionViewModelCondition></StateTransition>'
            )
        lines.append('                </AnyState>')
        lines.append(f'                <ExitState x="{180 * (len(states) + 1)}" y="-140"/>')
        lines.append(f'                <EntryState x="0" y="0"><StateTransition stateToId="{states[0][1]}"/></EntryState>')
        for idx, (_, st_id, anim_id) in enumerate(states):
            lines.append(f'                <AnimationState x="{160 + idx * 160}" y="0" animationId="{anim_id}" id="{st_id}"/>')
        lines.append('            </StateMachineLayer>')
        return "\n".join(lines)

    sm_loco = make_sm_layer("LocomotionLayer", "0:42", [
        (0, "0:710", "0:500"),
        (1, "0:711", "0:501"),
        (2, "0:712", "0:502"),
        (3, "0:713", "0:503"),
        (4, "0:714", "0:504"),
    ], trans_dur=100)
    sm_emo = make_sm_layer("EmotionLayer", "0:43", [
        (0, "0:720", "0:510"),
        (1, "0:721", "0:511"),
        (2, "0:722", "0:512"),
        (3, "0:723", "0:513"),
    ])
    sm_beak = make_sm_layer("BeakLipSyncLayer", "0:44", [
        (0, "0:730", "0:520"),
        (1, "0:731", "0:521"),
        (2, "0:732", "0:522"),
        (3, "0:733", "0:523"),
        (4, "0:734", "0:524"),
        (5, "0:735", "0:525"),
        (6, "0:736", "0:526"),
    ])
    sm_outfit = make_sm_layer("OutfitLayer", "0:45", [
        (0, "0:740", "0:530"),
        (1, "0:741", "0:531"),
        (2, "0:742", "0:532"),
    ])

    rml = f'''<Rive version="1" kind="fragment">
    <!-- ==================== BABY DUCK v3.0 ASSETS (BANDANA #3 + SATCHEL #10) ==================== -->
    <ImageAsset file="assets/torso_naked_34.png" name="torso_naked_34" id="0:100"/>
    <ImageAsset file="assets/bandana_front.png" name="bandana_front" id="0:160"/>
    <ImageAsset file="assets/bandana_back.png" name="bandana_back" id="0:161"/>
    <ImageAsset file="assets/satchel_front.png" name="satchel_front" id="0:162"/>
    <ImageAsset file="assets/satchel_back.png" name="satchel_back" id="0:163"/>
    <ImageAsset file="assets/duck_tail.png" name="duck_tail" id="0:101"/>
    <ImageAsset file="assets/wing_left.png" name="wing_left" id="0:102"/>
    <ImageAsset file="assets/wing_right.png" name="wing_right" id="0:103"/>
    <ImageAsset file="assets/wing_arm_grip.png" name="wing_arm_grip" id="0:151"/>
    <ImageAsset file="assets/wing_arm_grip_thumb_front.png" name="wing_arm_grip_thumb_front" id="0:152"/>
    <ImageAsset file="assets/prop_blue_triangle.png" name="prop_blue_triangle" id="0:153"/>
    <ImageAsset file="assets/fly_wing_left.png" name="fly_wing_left" id="0:104"/>
    <ImageAsset file="assets/fly_wing_right.png" name="fly_wing_right" id="0:105"/>
    <ImageAsset file="assets/leg_left_v4.png" name="leg_left_v4" id="0:106"/>
    <ImageAsset file="assets/leg_right_v4.png" name="leg_right_v4" id="0:107"/>
    <ImageAsset file="assets/foot_flat_v4.png" name="foot_flat_v4" id="0:108"/>
    <ImageAsset file="assets/foot_flat_v4.png" name="foot_flat_near_v4" id="0:109"/>
    <ImageAsset file="assets/foot_lifted_v4.png" name="foot_lifted_v4" id="0:110"/>
    <ImageAsset file="assets/foot_tiptoe_v4.png" name="foot_tiptoe_v4" id="0:112"/>
    <ImageAsset file="assets/head_blank_34.png" name="head_blank_34" id="0:111"/>

    <ImageAsset file="assets/eyes_open.png" name="eyes_open" id="0:115"/>
    <ImageAsset file="assets/eyes_giggle.png" name="eyes_giggle" id="0:116"/>
    <ImageAsset file="assets/eyes_worried.png" name="eyes_worried" id="0:117"/>
    <ImageAsset file="assets/eyes_sleepy.png" name="eyes_sleepy" id="0:118"/>

    <ImageAsset file="assets/beak_quack_small.png" name="beak_quack_small" id="0:120"/>
    <ImageAsset file="assets/beak_smile_34.png" name="beak_smile_34" id="0:121"/>
    <ImageAsset file="assets/beak_ah.png" name="beak_ah" id="0:122"/>
    <ImageAsset file="assets/beak_oh.png" name="beak_oh" id="0:123"/>
    <ImageAsset file="assets/beak_grin.png" name="beak_grin" id="0:124"/>
    <ImageAsset file="assets/beak_worried.png" name="beak_worried" id="0:125"/>
    <ImageAsset file="assets/beak_blow.png" name="beak_blow" id="0:126"/>

    <ViewModel defaultInstanceId="0:41" name="DuckRigVM" id="0:40">
        <ViewModelPropertyNumber name="locomotionState" id="0:42"/>
        <ViewModelPropertyNumber name="emotionState" id="0:43"/>
        <ViewModelPropertyNumber name="beakPhoneme" id="0:44"/>
        <ViewModelPropertyNumber name="outfitId" id="0:45"/>

        <ViewModelInstance exports="true" name="Default" id="0:41">
            <ViewModelInstanceNumber propertyValue="0" viewModelPropertyId="0:42"/>
            <ViewModelInstanceNumber propertyValue="0" viewModelPropertyId="0:43"/>
            <ViewModelInstanceNumber propertyValue="0" viewModelPropertyId="0:44"/>
            <ViewModelInstanceNumber propertyValue="0" viewModelPropertyId="0:45"/>
        </ViewModelInstance>
    </ViewModel>

    <Artboard defaultStateMachineId="0:700" viewModelId="0:40" viewModelInstanceId="0:41" styleId="0:5" width="720" height="720" name="DuckRig" id="0:2">
        <LayoutComponentStyle name="Artboard Style" id="0:5"/>
        <Fill name="StudioBg">
            <SolidColor colorValue="FFF4EFE4" name="StudioBgColor"/>
        </Fill>

        <!-- 1. SKELETON -->
        <Node x="0" y="0" name="RigRoot" id="0:210">
            <Node x="{LEG_L_X:.1f}" y="{ANKLE_L_Y:.1f}" name="FootTargetL" id="0:220"/>
            <Node x="{LEG_R_X:.1f}" y="{ANKLE_R_Y:.1f}" name="FootTargetR" id="0:221"/>
            <Node x="{TP_L_WX:.1f}" y="{TP_L_WY:.1f}" name="WingTargetL" id="0:222"/>
            <Node x="{TP_R_WX:.1f}" y="{TP_R_WY:.1f}" name="WingTargetR" id="0:223"/>

            <RootBone x="{PELVIS_X:.1f}" y="{PELVIS_Y:.1f}" length="{PELVIS_LEN:.1f}" rotation="-1.5707963" name="PelvisBone" id="0:230">
                <RootBone x="{-(HIP_L_Y - PELVIS_Y):.2f}" y="{(HIP_L_X - PELVIS_X):.2f}" length="{THIGH_LEN:.1f}" rotation="3.1415927" name="ThighLBone" id="0:240">
                    <Bone length="{SHIN_LEN:.1f}" rotation="0" name="ShinLBone" id="0:241">
                        <IKConstraint targetId="0:220" parentBoneCount="1" invertDirection="true" name="LegLIK" id="0:242"/>
                        <Node x="{SHIN_LEN:.1f}" y="0" rotation="-1.5707963" name="AnkleLNode" id="0:243"/>
                    </Bone>
                </RootBone>

                <RootBone x="{-(HIP_R_Y - PELVIS_Y):.2f}" y="{(HIP_R_X - PELVIS_X):.2f}" length="{THIGH_LEN:.1f}" rotation="3.1415927" name="ThighRBone" id="0:250">
                    <Bone length="{SHIN_LEN:.1f}" rotation="0" name="ShinRBone" id="0:251">
                        <IKConstraint targetId="0:221" parentBoneCount="1" invertDirection="true" name="LegRIK" id="0:252"/>
                        <Node x="{SHIN_LEN:.1f}" y="0" rotation="-1.5707963" name="AnkleRNode" id="0:253"/>
                    </Bone>
                </RootBone>

                <RootBone x="{TAIL_LX:.2f}" y="{TAIL_LY:.2f}" length="44" rotation="{TAIL_LROT:.6f}" name="TailBone" id="0:235"/>

                <Bone length="{TORSO_LEN:.1f}" rotation="0" name="TorsoBone" id="0:231">
                    <RootBone x="{GRAB_LX:.2f}" y="{GRAB_LY:.2f}" length="96" rotation="{GRAB_LROT:.6f}" name="GrabArmBone" id="0:265"/>

                    <RootBone x="{UW_R_LX:.2f}" y="{UW_R_LY:.2f}" length="{UW_R_LEN:.2f}" rotation="{UW_R_LROT:.6f}" name="UpperWingRBone" id="0:260">
                        <Bone length="{FW_R_LEN:.2f}" rotation="{FW_R_LROT:.6f}" name="ForeWingRBone" id="0:261">
                            <IKConstraint targetId="0:223" parentBoneCount="1" invertDirection="true" name="WingRIK" id="0:262"/>
                            <Node x="{FW_R_LEN:.2f}" y="0" rotation="0" name="WingTipRNode" id="0:263"/>
                        </Bone>
                    </RootBone>

                    <RootBone x="{UW_L_LX:.2f}" y="{UW_L_LY:.2f}" length="{UW_L_LEN:.2f}" rotation="{UW_L_LROT:.6f}" name="UpperWingLBone" id="0:270">
                        <Bone length="{FW_L_LEN:.2f}" rotation="{FW_L_LROT:.6f}" name="ForeWingLBone" id="0:271">
                            <IKConstraint targetId="0:222" parentBoneCount="1" invertDirection="true" name="WingLIK" id="0:272"/>
                            <Node x="{FW_L_LEN:.2f}" y="0" rotation="0" name="WingTipLNode" id="0:273"/>
                        </Bone>
                    </RootBone>

                    <Bone length="88" rotation="0" name="HeadBone" id="0:232"/>
                </Bone>
            </RootBone>
        </Node>

        <!-- 2. VISUAL LAYERS — FRONT (TOP) TO BACK (BOTTOM) -->

        <!-- [LAYER 1] FEATHERED WING-MITTEN BLOCK GRAB ASSEMBLY (SLIMMED TO MATCH NORMAL WING WIDTH!) -->
        <Node x="0" y="0" opacity="0" name="GrabAssembly" id="0:301">
            <TranslationConstraint targetId="0:265" strength="1" name="GrabPos"/>
            <RotationConstraint targetId="0:265" strength="1" copyFactor="1" offset="true" name="GrabRot"/>
            <Image x="-31.8" y="35.0" scaleX="0.62" scaleY="0.54" assetId="0:152" name="WingThumbFrontImg" id="0:302"/>
            <Image x="-92.0" y="27.5" scaleX="0.60" scaleY="0.60" rotation="-0.06" assetId="0:153" name="BlueTriangleBlockImg" id="0:306"/>
            <Image x="-31.8" y="35.0" scaleX="0.62" scaleY="0.54" assetId="0:151" name="WingGripBodyImg" id="0:307"/>
        </Node>

        <!-- [LAYER 2] NEAR / RIGHT SOFT-MESH WING (IN FRONT OF SATCHEL STRAP & BANDANA!) -->
        <Solo activeComponentId="0:310" name="WingNearModeSolo" id="0:309">
            <Image x="422" y="458" assetId="0:103" name="WingNearSoft" id="0:310">
                {wing_r_mesh}
            </Image>
            <Node name="WingNearHiddenForGrab" id="0:314"/>
            <Node x="0" y="0" rotation="-1.29" name="FlyWingNearAnchor" id="0:312">
                <TranslationConstraint targetId="0:260" strength="1" name="FlyWingRPos"/>
                <RotationConstraint targetId="0:260" strength="0.72" copyFactor="1" offset="true" name="FlyWingRRot"/>
                <Image x="58" y="-52" scaleX="0.82" scaleY="0.82" rotation="0.16" assetId="0:105" name="FlyWingRightImg" id="0:313"/>
            </Node>
        </Solo>

        <!-- [LAYER 3] HEAD VISUAL (+10% WIDER EYES, LOWER BEAK y=-1, RAISED +16px ABOVE NECK!) -->
        <Node x="0" y="0" rotation="1.5707963" name="HeadVisual" id="0:320">
            <TranslationConstraint targetId="0:232" strength="1" name="HeadPos"/>
            <RotationConstraint targetId="0:232" strength="1" copyFactor="1" offset="true" name="HeadRot"/>

            <!-- Beak dropped slightly lower (y=-1) nestled cleanly between rosy cheeks! -->
            <Solo activeComponentId="0:341" name="BeakSolo" id="0:340">
                <Image x="-38" y="-1" scaleX="0.82" scaleY="0.82" assetId="0:120" name="Beak_Quack" id="0:341"/>
                <Image x="-36" y="-3" scaleX="0.80" scaleY="0.80" assetId="0:121" name="Beak_Smile" id="0:342"/>
                <Image x="-38" y="1"  scaleX="0.80" scaleY="0.80" assetId="0:122" name="Beak_Ah" id="0:343"/>
                <Image x="-38" y="1"  scaleX="0.82" scaleY="0.82" assetId="0:123" name="Beak_Oh" id="0:344"/>
                <Image x="-38" y="1"  scaleX="0.82" scaleY="0.82" assetId="0:124" name="Beak_Grin" id="0:345"/>
                <Image x="-38" y="-3" scaleX="0.82" scaleY="0.82" assetId="0:125" name="Beak_Worried" id="0:346"/>
                <Image x="-40" y="-1" scaleX="0.82" scaleY="0.82" assetId="0:126" name="Beak_Blow" id="0:347"/>
            </Solo>

            <!-- +10% Wider Soulful Eyes & Lifted Brows! -->
            <Solo activeComponentId="0:331" name="EyesSolo" id="0:330">
                <Image x="-22" y="-66" scaleX="0.82" scaleY="0.82" assetId="0:115" name="Eyes_Open" id="0:331"/>
                <Image x="-22" y="-64" scaleX="0.82" scaleY="0.82" assetId="0:116" name="Eyes_Giggle" id="0:332"/>
                <Image x="-22" y="-66" scaleX="0.82" scaleY="0.82" assetId="0:117" name="Eyes_Worried" id="0:333"/>
                <Image x="-22" y="-66" scaleX="0.82" scaleY="0.82" assetId="0:118" name="Eyes_Sleepy" id="0:334"/>
            </Solo>

            <Image x="-8" y="-68" scaleX="0.86" scaleY="0.86" assetId="0:111" name="DuckHeadBlank" id="0:325"/>
        </Node>

        <!-- [LAYER 4] OUTFIT FRONT LAYERS (RED KNIT BANDANA #3 + TAN EXPLORER SATCHEL #10 ON TORSO!) -->
        <Node x="0" y="0" rotation="1.5707963" name="OutfitFrontAnchor" id="0:409">
            <TranslationConstraint targetId="0:231" strength="1" name="OutFPos"/>
            <RotationConstraint targetId="0:231" strength="1" copyFactor="1" offset="true" name="OutFRot"/>
            <Image x="12" y="-20" scaleX="0.54" scaleY="0.54" rotation="-0.08" assetId="0:160" name="BandanaFrontImg" id="0:410"/>
            <Image x="20" y="44" scaleX="0.58" scaleY="0.58" rotation="0.06" assetId="0:162" name="SatchelFrontImg" id="0:411"/>
        </Node>

        <!-- [LAYER 5] BARE FLUFFY BUTTER-YELLOW DUCKLING TORSO (ZERO LEG OBSTRUCTION!) -->
        <Node x="0" y="0" rotation="1.5707963" name="TorsoNakedVisual" id="0:349">
            <TranslationConstraint targetId="0:231" strength="1" name="TorsoPos"/>
            <RotationConstraint targetId="0:231" strength="1" copyFactor="1" offset="true" name="TorsoRot"/>
            <Image x="4" y="2" scaleX="0.64" scaleY="0.64" assetId="0:100" name="Torso_Naked" id="0:351"/>
        </Node>

        <!-- [LAYER 6] OUTFIT BACK LAYERS (BANDANA INNER NECK LOOP + SATCHEL BACK STRAP BEHIND TORSO!) -->
        <Node x="0" y="0" rotation="1.5707963" name="OutfitBackAnchor" id="0:414">
            <TranslationConstraint targetId="0:231" strength="1" name="OutBPos"/>
            <RotationConstraint targetId="0:231" strength="1" copyFactor="1" offset="true" name="OutBRot"/>
            <Image x="12" y="-20" scaleX="0.54" scaleY="0.54" rotation="-0.08" assetId="0:161" name="BandanaBackImg" id="0:412"/>
            <Image x="20" y="44" scaleX="0.58" scaleY="0.58" rotation="0.06" assetId="0:163" name="SatchelBackImg" id="0:413"/>
        </Node>

        <!-- [LAYER 7] NEAR / ANATOMICAL LEFT SOFT-MESH LEG (HIGH KNEE y=540, EXTENDED BALL-AND-SOCKET ANKLE y=621!) -->
        <Image x="{LEG_R_IMG_X:.2f}" y="{LEG_R_IMG_Y:.2f}" assetId="0:107" name="LegRMeshImg" id="0:360">
            {leg_r_mesh}
        </Image>

        <!-- [LAYER 8] NEAR / ANATOMICAL LEFT BALL-AND-SOCKET WEBBED FOOT (ZERO CALF STALK, ZERO FOOT OVERLAP!) -->
        <Node x="0" y="0" name="FootRVisual" id="0:363">
            <TranslationConstraint targetId="0:253" strength="1" name="FootRPos"/>
            <RotationConstraint targetId="0:253" strength="0" copyFactor="1" offset="true" name="FootRRotFollow" id="0:364"/>
            <Solo activeComponentId="0:367" name="FootRShapeSolo" id="0:366">
                <Image x="-25.81" y="8.70" scaleX="0.58" scaleY="0.58" assetId="0:109" name="FootR_FlatNear34" id="0:367"/>
                <Image x="-22.33" y="15.08" scaleX="0.58" scaleY="0.58" assetId="0:110" name="FootR_Lifted" id="0:368"/>
                <Image x="-22.33" y="15.08" scaleX="0.58" scaleY="0.58" assetId="0:112" name="FootR_TiptoeContact" id="0:369"/>
            </Solo>
        </Node>

        <!-- [LAYER 9] FAR / ANATOMICAL RIGHT SOFT-MESH LEG (HIDDEN THIGH, BACKWARD BIRD-HEEL y=548!) -->
        <Image x="{LEG_L_IMG_X:.2f}" y="{LEG_L_IMG_Y:.2f}" assetId="0:106" name="LegLMeshImg" id="0:370">
            {leg_l_mesh}
        </Image>

        <!-- [LAYER 10] FAR / ANATOMICAL RIGHT BALL-AND-SOCKET WEBBED FOOT (ZERO CALF STALK, ZERO FOOT OVERLAP!) -->
        <Node x="0" y="0" name="FootLVisual" id="0:373">
            <TranslationConstraint targetId="0:243" strength="1" name="FootLPos"/>
            <RotationConstraint targetId="0:243" strength="0" copyFactor="1" offset="true" name="FootLRotFollow" id="0:374"/>
            <Solo activeComponentId="0:377" name="FootLShapeSolo" id="0:376">
                <Image x="-25.81" y="8.70" scaleX="0.58" scaleY="0.58" assetId="0:108" name="FootL_FlatSide" id="0:377"/>
                <Image x="-22.33" y="15.08" scaleX="0.58" scaleY="0.58" assetId="0:110" name="FootL_Lifted" id="0:378"/>
                <Image x="-22.33" y="15.08" scaleX="0.58" scaleY="0.58" assetId="0:112" name="FootL_TiptoeContact" id="0:379"/>
            </Solo>
        </Node>

        <!-- [LAYER 11] WAGGING YELLOW TAIL -->
        <Node x="0" y="0" rotation="0.40" name="TailVisual" id="0:356">
            <TranslationConstraint targetId="0:235" strength="1" name="TailPos"/>
            <RotationConstraint targetId="0:235" strength="1" copyFactor="1" offset="true" name="TailRot"/>
            <Image x="24" y="-8" scaleX="0.82" scaleY="0.82" assetId="0:101" name="DuckTailImg" id="0:357"/>
        </Node>

        <!-- [LAYER 12] FAR / LEFT SOFT-MESH WING -->
        <Solo activeComponentId="0:390" name="WingFarModeSolo" id="0:389">
            <Image x="278" y="458" assetId="0:102" name="WingFarSoft" id="0:390">
                {wing_l_mesh}
            </Image>
            <Node x="0" y="0" rotation="-1.86" name="FlyWingFarAnchor" id="0:392">
                <TranslationConstraint targetId="0:270" strength="1" name="FlyWingLPos"/>
                <RotationConstraint targetId="0:270" strength="0.72" copyFactor="1" offset="true" name="FlyWingLRot"/>
                <Image x="-76" y="-54" scaleX="0.82" scaleY="0.82" rotation="-0.18" assetId="0:104" name="FlyWingLeftImg" id="0:393"/>
            </Node>
        </Solo>

        <!-- [LAYER 13 — VERY BOTTOM] GROUND CONTACT SHADOW -->
        <Shape x="352" y="656" name="GroundShadow" id="0:399">
            <Ellipse width="210" height="32" name="ShadowOval"/>
            <Fill name="ShadowFill">
                <SolidColor colorValue="2E524234" name="ShadowColor"/>
            </Fill>
        </Shape>

        <!-- ==================== ANIMATION TIMELINES ==================== -->
{anim_idle}
{anim_walk}
{anim_hop}
{anim_grab}
{anim_fly}
{anims_emo}
{anims_beak}
{anims_outfit}

        <!-- ==================== 4-LAYER STATE MACHINE (MainRig) ==================== -->
        <StateMachine name="MainRig" id="0:700">
{sm_loco}
{sm_emo}
{sm_beak}
{sm_outfit}
        </StateMachine>
    </Artboard>
</Rive>
'''
    with open(OUT_RML, "w", encoding="utf-8") as f:
        f.write(rml)
    print(f"Wrote v3.0 {OUT_RML} ({len(rml)} bytes)")


if __name__ == "__main__":
    build_rml()
