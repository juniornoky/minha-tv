/*
  FORMATO DE CADA VÍDEO (medido no YouTube em 28/11/2026)
  ------------------------------------------------------
  4:3    = gravação 4:3 (como as TVs da época): enche a tela da TV
  16:9   = vídeo largo de verdade: aparece inteiro, com uma faixa preta em cima e embaixo
  janela = vídeo 16:9 que na verdade é uma gravação 4:3 com faixas dos lados: as faixas ficam fora da tela
  Vídeo que não estiver aqui (como os de "Meus vídeos") é medido sozinho na primeira vez que passa.
*/
window.MINHA_TV_FORMATOS = {
  '4:3': [
    '-ian9gKC5BE -lWOxalV0ho -uNBMs8htT4 -z65ZPU3n3g 0VTvJ-_4phM 0acb1ph8JGU 0eWoutIRwJA 1HJ8Gj9YwGs',
    '1fFvtVnsowM 1kWy2nAeC48 1sZ2PEyhJA4 22ocrZjEkJU 2V6S4zW5WuY 2aziLLbFm-c 2sddp3jVozE 3EP6K7xOQRQ',
    '3FkmLwprWNg 3TpKFcL1WE8 3Uq2Gt5N5Z8 41kLZ5iRq_w 48vaWP7piB4 4Xx4VDiuEYg 4tNA12iWXx4 4w-638V-OJo',
    '50ebV-YzXbE 5nZs4IBSUhY 5wFed2UPer4 5xltOjZzHRc 6BF1_z1zlIM 6JPw90Dy8gc 6O-jgHCaQ7w 6x1M1I7as64',
    '75dKchF_MKU 76NBS_Z_oKc 7Xncva0vO9E 7f9xShH_Vhs 7gsMYh2M24I 7p6Y45lSoyY 81CCNz0zu5o 8IklWF_p_sw',
    '8R26nn7M208 8c5ydS-kKdc 8twGLv0gdys 9-065UWB2_8 937elPTUk0c 9RxqNqcjQBs A8mB0fiskfI AQwGjPZL9a0',
    'AiVlM7J_6zw Aww66v81wEE B56vzNzTyY4 B5P07DWrRaM BQzDrMBvgDQ B_O8FCMG1h8 BeEXQTWZvZ8 CPyse6dMIH4',
    'CYay0K9T2S4 Cdy5fzlKzLw CkLgYncKEuY Cp3MqCCXgiE CvsA5t_Mqj0 D675N0NJx00 DMtJ3V0BmuI DQKk4cydNUc',
    'DedrW7eUrK8 E-R2NQ5uDRQ ECJ1VtaMgWU EGn2CPfLQi4 EI5IYwSBox0 EPDPTYhWafM EVhb7ZfmGmA Em9IfsvIEic',
    'EnTMSO8zkzM EwOX3EUocxY FKqSLDJm60Y FQWcREiWEx4 Frq8uBW-STM FzLraGVtR7s G3YHhAuihiE G8VLd5gS8OI',
    'GWvKJZb9zsQ H9rVlxzt8DM HNb8A-2-48U Har2722fMI0 HuKELwFsRLo HvEi0d0iKx0 HzbOhR_b0XM IKlfsCpKZXQ',
    'IQHjbL0qZbY IROgVmzgfKM Ih8vMsJa4Ro JPjn0cdQ4AY JZ7mDDXjAL0 Jni0PtSVsWM Jz-BjrCLeVs K91rXFUhAEo',
    'KDvSUm66nuI KFXUoEGkIw4 KMChr_IFXKc KVQ1ld-ZNv4 Kf3L3uccdkI Kt5Vo-x7hy8 KtyD1-KOQ4Q Kw_Ekf4vJ18',
    'L7vmRtV-zp0 LIrbdE8spt4 Lu3V0ySM4lY M7hIP41Cf8o M9xFHg8diXs MGt7pTKVH7A MOlAPMugizs MQ3SjO92k0A',
    'MTGswg9Hy_8 Mq3UXBXKV28 MqplKppsMfA Mt08KMETjRk N55r_SeRaRE N6BHkKMzt9c NRh2qCNiQTg NXzygZqFNmw',
    'O-VlCnu58L0 O3nau-Bs6ik OQPj7R3vV-g OdFxI_lpRKU Oe86_4QEAZM OrhMDE6oVhk PHDrKXaTG84 PeGzBGsn7BQ',
    'Q1-Q08GlYU4 Q6WCPzsoAps QUi83tXQOKs QmB0qKS4xeE R3OTDKJZfDQ Rcr9GffeInk RiDtpVZQ0-Y Rr1psSJOzQg',
    'Rv_5Zz0ZfII SGvqFnGwItw SLX9z4kcnbw SUBCDrem5Bc SVxxG-aWux8 Sihs30O3qVI TN8ixGGe660 U2XHmTo9Fhk',
    'UAMMY7wYLvU UDMTiqmtIxw UOP5veMIxmE UVVSNQcB3iI UfIP5IUPwks UgKTR0MLjYc Um2XI3tLekY Uoo_KXZE0Zc',
    'UvBvJ4O6_m8 Uw5mIoEbLpo V1q_350KS4E VVzhNLoaiVk V_931yoWoc0 VpdjIq81kVs WP82D-jh-iY Wh9Lq1hQ9W0',
    'Wy4aE_gfrmE XDqfd55bSSg XOOUxz-63uw XTwsO0zGj7c XZIF22QgiRU XjL53Nep5ro Y3qn4YUJk18 Y8j-jcTxO54',
    'YDd6ukTTM-4 YFyjDvEQNQg YKiiPc11U9E YeL9qvhpC8I YjB9mm4O6xM YjsD7NZriJ0 Yjvt3NTvaVI Yy6x9hTWB1M',
    'Z-3udfW_rZk Z5CIlR194-U Z8d_6jl4TC4 ZX4-_f-66FU ZbAJl5FRtEY ZdQzKHxOb-c _35GESHE5SI _QVDime2MHA',
    '_pZyACSwPCk _qQNwnJLiLg _xIuE-l-ObY aL7RF2vcC5c ae6DBpH4M84 b8ihybwI7Io bFXz4X1esDU bMUim1ZGvag',
    'bReyliPpBKc bcmQUDqHT_g bj40zc1a3EY bzh6nH0RBZ0 c5z7yGutwAM c6n-RWqzr_o cD06rlqS6Qw cR021aRtw9Q',
    'ch8LCXMEAwg cl6RcmEj3ec cqRcsDjtg5s cthm4-iTPls d5-MMWeGx44 d7u86CFd3NM dAMrtpjfekw dsWDdRuEnuw',
    'e-9ItDnTigk eXh6zwMauno ebnmtk0NMFs eloXpWbHl-8 fMHNr3jeTa0 gEmzc8zXPbg gpiEHtV0IPI gqjOHIMAKqQ',
    'hGNPqVRdnWc hT7Bw40aGPQ hfth1z2rHB8 i45vXfVKnLI iblmYSAlnfk itw81315qOs j5YQh7PdCpk jMUGG_w6xKk',
    'jQeAWGMdGBA jslsk7FDE2w k1j8jqU9EfM kT_kEwVXVr4 kem13BVEmOY kgabLUgqyvY kwBU1Yozds0 kwmZQYCb9bo',
    'lWk9Zo5OnSE lfNikzAhIvo loVJ8kv-upM mGdKP8R656A mIPh8CVGUlQ mQ7ZeFFGt-A mwuvLB43-0I n-NHqcqHdKc',
    'nYpzJvknY_8 ncwRO3Gzuqk nynZ8UMUNhE oSBbAb_bDGw obLBEW_jR28 ocDlTUCHKQI p5wZ7Cg8gVo pFtHpIJB3ck',
    'pclavt_tkgU prbKuey9pVc ptC0sC-Pq9U q8erJ0LMbUQ qC0Nhw13L-E qMZT3jKPvE0 qiWgcGmET80 qzzr7NN1EKU',
    'rZpE6F4lYGQ rcI_9N5VfVI rmbgC4c6pnI rwVuFW6rcBo sLgTIyVhSPg sST4auInvXw sYp0vblBfGc smZCzYJLnaI',
    'sp4gBzeFmIs st6SprZgKBE tEULvwgWrQI tUo8oBlig7k tXRmEKch8ps tYdtjwUvyfc txFsM8s-_Y0 ty8Y36Sczzg',
    'u1Y2nuMyh6s uQDlIhO2qCE ubmDIw7hbrs uh7d_mTti2U umcX19AviwY uu0x7sJyqJ0 uvNlqnwpABY uvkUJYOG3og',
    'v-XuirM3dr0 vAW8NDXhc94 vC6jM1a0D_w vGbT1aQT0UE v_ata31lSo8 vdqc07r9rik vi1kJ6UBj5c w5Ge4AMNIas',
    'wEQMDGBm55E wPC7olgiwZc wuDcEpq7dfc xMyoPqZNQ4Q xgxs7xHPgwg y70i7hw3kMA yHk51NTj_lo yPr1yY7yA84',
    'yhNxbTvtUvU zp2eCchXjKI zrAnhBX3Css zuaG-3YsnE0'
  ],
  '16:9': [
    '-vPTX1ZFRcc 0B_vPD9Mo0o 0DPAi6AEp-s 0dLX40UMUKo 1iQk_SU-TN0 49AMC1K-RJw 4g1O-CbscJA 5QMUR5xVWEY',
    '6dRV6iuMkl4 7G3i4jz32w4 7GvpWl--X3s 88dk2hyIwCM 8VKuUWE-0KE 8xCSJ1NvjjQ 9Hh1m-xz5EM APbyeIbKdjE',
    'B7w5FBJflWc Biax7TOEj3I BoRgL1YzJlc Bw1WBruxjDE CLa8hJWpVW0 CkNocSpAug0 D93NfCKGpM4 DT6F_y1z3Qg',
    'DjPtwYunRq4 DxtyNRvd3C0 E-la3WQ9yyw EHlZEcy24q8 EvWK-7XHSS0 F58ou6cstM0 FOYDV0svQPs GGHv11n13z0',
    'ILn5Jb41oeI JBZfKHftVSM JLf1rmx2K_c KVrLZDRapdo LxvLym1pP4I M1zFfISJAJ4 MT_RnvCpOsc POaUTaE420A',
    'Q57xu1lUrT8 RmFPyfXyAo4 UA8GcYzIOQk UtURstRRrFw V3FUUEPXCtA VRfjyToeuis ViVpym2if64 Vml49tyw5Og',
    'XHcE5EHTtxw Xo3V-f7erXE Y7bvTt2o910 YAiBIIGznmU Y_lB6d00UiM Z52M4sZk_Fg ZPZ_2Zc85PQ ZWG1S0b3Q6Y',
    'ZwEtuIzGI08 aRzeXNKkzvI aXJ_Ub1xbhw detrIBy00aI dfhMU0AuBJ0 dfuYhrDftR8 dk0i0tOZNOM e6bB22G7E2o',
    'e7Ut3fAXpEQ eAS0XDyI_M8 eY0qm-31ZAU fspXnq3Q7RU g5HoYefHqwQ io2x1ss3t44 j87xU-iyuxE jMUcipK-fG8',
    'k4_l4YzQJzI kdOGKKjDY60 mLjAjcYI7A8 mg45N7-gcAY nL3Rmbu01yQ o2f5XvQ9iS8 oMsbC0VXk9g oyikMlvYTC8',
    'p_xfy8mxBtk pborBLhRbYo piOIkinulPc pqu6J3-LRp8 rDcXnrHyB_c rkrLS3gD2VM sBIRm2NSOqA t_7Fc_wZgEM',
    'vbIzgrQCxLs woBw_Dk7kmk wsjy-e6kFRI x5cdCh9WAj8 x7WHL-o5tMo xhCtZha_reQ yxIeHCwi8dU'
  ],
  'janela': [
    '-78IpWoRUSc 03g9uLwksSA 1_ZiANbrZIs 1td05SUSioA 25QoILAZXgU 2pURt2x3dG0 34sQczXHYpk 3OKgxFDn6uQ',
    '3lV4YT4H_XM 42e1XPiggxk 5JZ_7PKUPWI 6RBGJqYKWhQ 6jpEXJDqzAo 75lScwEq7ow 7U-2j2dn4Gk 7i6PBzL_SRU',
    '8SGAU9UUMsk 9M5KoxTQ794 9Q9xPrrNZQE 9gljpclt20I AoyMnBU1vRU B84Wm9P8FcI Bty6fY69aG4 C9j6qQyJywE',
    'D1GNSH_8yC8 D5rUTXfK8z4 DHTiLjmu9_M GV2-u_ZJUok GnRwzRZEnEo Hu7KgU4-YQ0 L0-rKXJU1fo L1HWiQkF3hI',
    'NKvy03XO3Io NkfAOGFei2w O5PpxPNnEWg QiGKWKve8LU QiVVzzTLuz0 R--VZ2CQ9FU R0IoeEvWloI Ri14xB9zFkU',
    'Sob1xGthNOk TYaTTGLKI2Y UAwU_eU2DJ0 UgD4XCosonA UgkpgKvEYus VFn0m7fhEZw VLnMmwTW1bc W4-G-itMgjI',
    'WMjcrT7R22c WbuGegayiPs YeyvDLW1H8k ZooYVhYrOt4 _9a-7s-OUMQ _FL-_Z8PuHA _RGoj0BPypk _ha32UqM5GE',
    '_kxg9Ye1k-4 apgtcl_4KnY b-hE4iyTibM bJ6yv7BSXRY c9hgmueEnAg dMmd-61N82g dVKOK4cfRbA g6k4yxj2YY0',
    'hXnPu_sr-vk hbCjGobVzUI hw0yaHubcrQ i9L_-UkUdy0 isFjwmlrS-c iurCtqJfinw lFX4nDZ0yFY nbwOBWOaoNs',
    'o96P7sxj2NQ oQ6rjGhFCfo oZmHaDGu5HA p5lHc9a2jw0 pCM-j3mLe0Q pYLl0uFVfXs qEOTh9yb_SI qXncp8ornfQ',
    'qgeu-ULQb48 rGrqZnlwRqA s1nhFPGwU8o ugLcPPfjx7s uwzGpbOq2Fc v0O9Ki4I6vs vPD5SPzdHck wdisbyBteGQ',
    'yJiOpftRoNU ytG4TAHki_M z6E9FHo85kQ zi_D22C7oMc'
  ]
};
