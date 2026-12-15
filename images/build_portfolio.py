import json
import os
import re


def natural_sort_key(name):
    return [int(part) if part.isdigit() else part.lower() for part in re.split(r"(\d+)", name)]


def scan_category(images_root, cat_name, prefix_name):
    cat_dir = os.path.join(images_root, cat_name)
    results = []
    if not os.path.isdir(cat_dir):
        return results

    # 优先按 prefix_name + 数字（如 site1..site20, logo1..logo20）自然排序
    sub_dirs = [
        d for d in os.listdir(cat_dir)
        if os.path.isdir(os.path.join(cat_dir, d)) and not d.startswith(".")
    ]
    sub_dirs.sort(key=natural_sort_key)

    for idx, sub in enumerate(sub_dirs, 1):
        sub_path = os.path.join(cat_dir, sub)
        img_files = [
            f for f in os.listdir(sub_path)
            if os.path.isfile(os.path.join(sub_path, f))
            and not f.startswith(".")
            and f.lower().endswith((".jpg", ".jpeg", ".png", ".webp", ".gif"))
        ]
        img_files.sort(key=natural_sort_key)

        # 如果该子文件夹里还没有放图片（比如空文件夹或只有占位文件），跳过不生成空卡片
        if not img_files:
            continue

        cover_file = next((f for f in img_files if "cover" in f.lower()), img_files[0])
        inner_files = [f for f in img_files if f != cover_file][:20]

        rel_cover = f"images/{cat_name}/{sub}/{cover_file}".replace("\\", "/")
        rel_images = [f"images/{cat_name}/{sub}/{f}".replace("\\", "/") for f in inner_files]

        results.append({
            "id": f"{cat_name}-{idx:02d}",
            "category": cat_name,
            "title": f"{idx:02d} / {sub}",
            "desc": "",
            "cover": rel_cover,
            "images": rel_images
        })

    return results


def main():
    images_root = "images"
    logo_works = scan_category(images_root, "logo", "logo")
    site_works = scan_category(images_root, "site", "site")
    all_projects = logo_works + site_works

    output_js = "var PROJECTS = " + json.dumps(all_projects, ensure_ascii=False, indent=2) + ";\n"
    with open("projects-data.js", "w", encoding="utf-8") as out_file:
        out_file.write(output_js)

    print(f"扫描完成：共生成 {len(all_projects)} 个有图片的作品（Logo 类 {len(logo_works)} 个，工地形象类 {len(site_works)} 个）。")
    print("已生成 projects-data.js，可直接复制里面的 var PROJECTS = [...] 替换到 index.html 中。")


if __name__ == "__main__":
    main()