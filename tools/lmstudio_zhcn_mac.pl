use strict;
use warnings;
use utf8;
use open ':std', ':encoding(UTF-8)';
use Encode qw(decode_utf8 encode_utf8);
use JSON::PP;
use Digest::SHA qw(sha256_hex);
use File::Basename qw(basename dirname);
use File::Copy qw(copy);
use File::Path qw(make_path);
use File::Spec;

my ($action, $project_dir, $force, $no_restart);
for (my $i = 0; $i < @ARGV; $i++) {
    if ($ARGV[$i] eq '--action') {
        $action = $ARGV[++$i];
    } elsif ($ARGV[$i] eq '--project') {
        $project_dir = $ARGV[++$i];
    } elsif ($ARGV[$i] eq '--force') {
        $force = 1;
    } elsif ($ARGV[$i] eq '--no-restart') {
        $no_restart = 1;
    } else {
        die "未知参数：$ARGV[$i]\n";
    }
}

$action ||= 'apply';
$project_dir ||= dirname(dirname(__FILE__));
die "操作参数只能是 apply 或 restore\n" unless $action eq 'apply' || $action eq 'restore';

my $script_dir = dirname(__FILE__);
my $backup_dir = File::Spec->catdir($project_dir, 'backup');
my $languages_dir = File::Spec->catdir($project_dir, 'language-pack');
my $dom_name = 'zh_cn_hardcoded.js';
my $dom_src = File::Spec->catfile($script_dir, $dom_name);
my $manifest_path = File::Spec->catfile($backup_dir, 'applied_manifest.json');
my $tested_version = '0.4.32+3';
my $closed_lmstudio = 0;
my $install;

sub read_raw {
    my ($path) = @_;
    open my $fh, '<:raw', $path or die "无法读取文件：$path\n";
    local $/;
    my $raw = <$fh>;
    close $fh;
    return $raw;
}

sub read_text {
    my ($path) = @_;
    return decode_utf8(read_raw($path), Encode::FB_CROAK);
}

sub write_text {
    my ($path, $text) = @_;
    my $tmp = "$path.zhcn_tmp.$$";
    open my $fh, '>:raw', $tmp or die "无法写入临时文件：$tmp\n";
    print {$fh} encode_utf8($text);
    close $fh or die "无法完成临时文件写入：$tmp\n";
    rename $tmp, $path or die "无法替换文件：$path\n";
}

sub copy_atomic {
    my ($src, $dst) = @_;
    my $tmp = "$dst.zhcn_tmp.$$";
    copy($src, $tmp) or die "无法复制文件：$src -> $tmp\n";
    rename $tmp, $dst or die "无法替换文件：$dst\n";
}

sub sha256_file {
    my ($path) = @_;
    open my $fh, '<:raw', $path or die "无法读取文件：$path\n";
    my $sha = Digest::SHA->new(256);
    $sha->addfile($fh);
    close $fh;
    return $sha->hexdigest;
}

sub count_occurrences {
    my ($text, $needle) = @_;
    return 0 unless length $needle;
    my $count = 0;
    my $pos = 0;
    while ((my $idx = index($text, $needle, $pos)) >= 0) {
        $count++;
        $pos = $idx + length($needle);
    }
    return $count;
}

sub replace_all {
    my ($text, $old, $new) = @_;
    my $out = '';
    my $pos = 0;
    while ((my $idx = index($text, $old, $pos)) >= 0) {
        $out .= substr($text, $pos, $idx - $pos) . $new;
        $pos = $idx + length($old);
    }
    return $out . substr($text, $pos);
}

sub read_json_file {
    my ($path) = @_;
    my $raw = read_raw($path);
    return JSON::PP->new->utf8->decode($raw);
}

sub write_json_file {
    my ($path, $data) = @_;
    my $json = JSON::PP->new->utf8->canonical->pretty->encode($data);
    write_text($path, decode_utf8($json, Encode::FB_CROAK));
}

sub app_bundle_from_candidate {
    my ($candidate) = @_;
    return '' unless defined $candidate && length $candidate;
    $candidate =~ s{/$}{};
    if ($candidate =~ m{^(.*\.app)(?:/Contents(?:/.*)?)?$}) {
        return $1;
    }
    if (-d File::Spec->catdir($candidate, 'Contents')) {
        return $candidate;
    }
    return '';
}

sub find_lmstudio_install {
    my @candidates;
    push @candidates, $ENV{LMSTUDIO_DIR} if $ENV{LMSTUDIO_DIR};

    my $home = $ENV{HOME} || '';
    my $app_loc = File::Spec->catfile($home, '.lmstudio', '.internal', 'app-install-location.json');
    if (-f $app_loc) {
        eval {
            my $info = read_json_file($app_loc);
            push @candidates, $info->{path} if $info && $info->{path};
        };
    }

    push @candidates, '/Applications/LM Studio.app';
    push @candidates, File::Spec->catfile($home, 'Applications', 'LM Studio.app') if $home;

    my %seen;
    for my $candidate (@candidates) {
        next unless defined $candidate && length $candidate;
        my $app = app_bundle_from_candidate($candidate);
        next unless $app;
        next if $seen{$app}++;
        my $renderer = File::Spec->catdir($app, 'Contents', 'Resources', 'app', '.webpack', 'renderer');
        my $index = File::Spec->catfile($renderer, 'index.html');
        next unless -f $index;
        opendir my $dh, $renderer or next;
        my @js = grep { /\.js\z/ && -f File::Spec->catfile($renderer, $_) } readdir $dh;
        closedir $dh;
        next unless @js;
        return {
            AppPath => $app,
            RendererDir => $renderer,
            AppDir => File::Spec->catdir($app, 'Contents', 'Resources', 'app'),
        };
    }
    return;
}

sub get_lmstudio_version {
    my ($install) = @_;
    my $path = File::Spec->catfile($install->{AppDir}, 'package.json');
    return '' unless -f $path;
    my $version = eval {
        my $pkg = read_json_file($path);
        $pkg->{version} || '';
    };
    return $version if defined $version && length $version;
    return '';
}

sub get_lmstudio_pids {
    my ($app_path) = @_;
    my @pids;
    open my $fh, '-|', 'ps', '-axo', 'pid=,command=' or return @pids;
    while (my $line = <$fh>) {
        next unless $line =~ /\Q$app_path\E\/Contents\//;
        $line =~ /^\s*(\d+)/ or next;
        push @pids, $1;
    }
    close $fh;
    return @pids;
}

sub stop_lmstudio {
    my ($app_path) = @_;
    my @pids = get_lmstudio_pids($app_path);
    return 1 unless @pids;
    print "正在自动关闭 LM Studio...\n";
    system('osascript', '-e', 'tell application "LM Studio" to quit') if $app_path;
    for (1 .. 10) {
        sleep 1;
        @pids = get_lmstudio_pids($app_path);
        return 1 unless @pids;
    }
    kill 'TERM', @pids;
    for (1 .. 6) {
        sleep 1;
        @pids = get_lmstudio_pids($app_path);
        return 1 unless @pids;
    }
    kill 'KILL', @pids;
    for (1 .. 6) {
        sleep 1;
        @pids = get_lmstudio_pids($app_path);
        return 1 unless @pids;
    }
    return 0;
}

sub start_lmstudio {
    my ($app_path) = @_;
    return if $no_restart;
    my @pids = get_lmstudio_pids($app_path);
    if (!@pids) {
        system('open', $app_path);
        sleep 2;
    }
}

sub set_language_to_zhcn {
    my $path = File::Spec->catfile($ENV{HOME} || '', '.lmstudio', 'settings.json');
    return unless -f $path;
    my $text = read_text($path);
    if ($text =~ s/"language"\s*:\s*"[^"]*"/"language":"zh_CN"/) {
        write_text($path, $text);
        print "已将应用语言设置为：简体中文\n";
    }
}

sub get_dictionary_plan {
    my ($install, $version, $literals) = @_;
    my $renderer = $install->{RendererDir};
    opendir my $dh, $renderer or die "无法打开 renderer 目录：$renderer\n";
    my @names = sort grep { /\.js\z/ && -f File::Spec->catfile($renderer, $_) } readdir $dh;
    closedir $dh;

    my @files;
    my @bad_details;
    for my $name (@names) {
        my $path = File::Spec->catfile($renderer, $name);
        my $text = read_text($path);
        my $has_any = 0;
        for my $item (@$literals) {
            if (count_occurrences($text, $item->{old}) || count_occurrences($text, $item->{new})) {
                $has_any = 1;
                last;
            }
        }
        next unless $has_any;

        my $patch_ok = 1;
        my $already_ok = 1;
        my $old_matches = 0;
        my $new_matches = 0;
        for my $item (@$literals) {
            my $old_count = count_occurrences($text, $item->{old});
            my $new_count = count_occurrences($text, $item->{new});
            $patch_ok = 0 unless $old_count == 1 && $new_count == 0;
            $already_ok = 0 unless $old_count == 0 && $new_count == 1;
            $old_matches++ if $old_count == 1 && $new_count == 0;
            $new_matches++ if $old_count == 0 && $new_count == 1;
        }

        if ($patch_ok) {
            my $patched = $text;
            $patched = replace_all($patched, $_->{old}, $_->{new}) for @$literals;
            push @files, { Name => $name, Path => $path, Mode => 'patch', Text => $text, PatchedText => $patched };
        } elsif ($already_ok) {
            push @files, { Name => $name, Path => $path, Mode => 'already', Text => $text, PatchedText => undef };
        } else {
            push @bad_details, "$name：旧版词典匹配 $old_matches/" . scalar(@$literals) . "，已汉化词典匹配 $new_matches/" . scalar(@$literals);
        }
    }

    die "兼容性检查未通过：当前 LM Studio（版本 " . ($version || '未知') . "）的 renderer 目录中没有找到与汉化包匹配的词典文件，无法安全汉化。\n为避免损坏软件，未修改任何文件。请确认安装的是 macOS 版 LM Studio；如果版本较新，请等待适配后再试。\n"
        unless @files || @bad_details;
    die "兼容性检查未通过：当前 LM Studio（版本 " . ($version || '未知') . "）的界面文件与汉化包不一致，无法安全汉化。\n  - " . join("\n  - ", @bad_details) . "\n\n可能原因：这个版本的词典发生了变化（本汉化包已完整验证 $tested_version）。\n"
        if @bad_details;

    my %modes = map { $_->{Mode} => 1 } @files;
    die "兼容性检查未通过：安装目录里的词典文件状态不一致（部分已汉化、部分为原版），无法继续。\n为避免损坏软件，未修改任何文件。请先运行“一键还原.command”，或重新安装 LM Studio 后再试。\n"
        if keys(%modes) > 1;
    my ($mode) = keys %modes;
    return { Mode => $mode, Files => \@files };
}

sub get_index_plan {
    my ($install, $dictionary_mode) = @_;
    my $path = File::Spec->catfile($install->{RendererDir}, 'index.html');
    my $text = read_text($path);
    my $tag = '<script src="zh_cn_hardcoded.js"></script>';
    my $tag_count = count_occurrences($text, $tag);
    die "兼容性检查未通过：index.html 中的汉化脚本引用出现多次，状态异常；未修改任何文件。\n"
        if $tag_count > 1;

    if ($dictionary_mode eq 'patch') {
        die "兼容性检查未通过：词典仍是原版，但 index.html 已经引用了汉化脚本，检测到部分汉化痕迹。\n"
            if $tag_count != 0 || index($text, 'zh_cn_hardcoded.js') >= 0;
        my $marker = '<script>const query = new URLSearchParams(location.search);';
        my $newline = index($text, "\r\n") >= 0 ? "\r\n" : "\n";
        my $patched;
        if (count_occurrences($text, $marker) == 1) {
            $patched = replace_all($text, $marker, $tag . $newline . $marker);
        } elsif (($text =~ s{</head>}{$tag . $newline . '</head>'}ige) == 1) {
            $patched = $text;
        } else {
            die "兼容性检查未通过：index.html 结构与汉化包预期不一致（找不到脚本注入位置），无法安全汉化；未修改任何文件。\n";
        }
        return { Name => 'index.html', Path => $path, Mode => 'patch', Text => $text, PatchedText => $patched };
    }

    die "兼容性检查未通过：词典已是汉化版，但 index.html 缺少汉化脚本引用，状态不完整；未修改任何文件。\n"
        unless $tag_count == 1;
    return { Name => 'index.html', Path => $path, Mode => 'already', Text => $text, PatchedText => undef };
}

sub write_manifest {
    my ($install, $version, $original_names, $patched_names) = @_;
    my %patched;
    my %original;
    for my $name (@$patched_names) {
        $patched{$name} = sha256_file(File::Spec->catfile($install->{RendererDir}, $name));
    }
    for my $name (@$original_names) {
        $original{$name} = sha256_file(File::Spec->catfile($backup_dir, "$name.orig"));
    }
    my $now = localtime;
    write_json_file($manifest_path, {
        lm_studio_version => $version,
        applied_at => $now,
        patched_sha256 => \%patched,
        original_sha256 => \%original,
    });
}

sub invoke_apply {
    my ($install, $version) = @_;
    my $literals_path = File::Spec->catfile($languages_dir, 'literals.json');
    die "缺少必要文件：$literals_path\n" unless -f $literals_path;
    die "缺少必要文件：$dom_src\n" unless -f $dom_src;
    my $literals = read_json_file($literals_path);
    die "literals.json 内容不完整。\n" unless ref($literals) eq 'ARRAY' && @$literals == 10;

    print "正在检查界面文件是否兼容汉化...\n";
    my $dict_plan = get_dictionary_plan($install, $version, $literals);
    my $index_plan = get_index_plan($install, $dict_plan->{Mode});
    my @dict_names = map { $_->{Name} } @{$dict_plan->{Files}};
    print "兼容性检查通过：词典文件 " . scalar(@dict_names) . " 个（" . join('、', @dict_names) . "），" .
        ($dict_plan->{Mode} eq 'patch' ? "可以安全汉化\n" : "已是汉化版\n");

    my $dom_path = File::Spec->catfile($install->{RendererDir}, $dom_name);
    my $dom_mode = 'write';
    my $dom_existed = -f $dom_path;
    my $old_dom_text;
    if ($dom_existed) {
        if (sha256_file($dom_path) eq sha256_file($dom_src)) {
            $dom_mode = 'already';
        } else {
            $old_dom_text = read_text($dom_path);
            $dom_mode = 'update' if index($old_dom_text, '__lmStudioZhDomPatchInstalled') >= 0;
            die "安装目录中已存在同名的 $dom_name，但它不是本补丁生成的文件；为避免覆盖未知文件，未修改任何文件。\n"
                unless $dom_mode eq 'update';
        }
    }

    my @orig_names = (@dict_names, 'index.html');
    if ($dict_plan->{Mode} eq 'already') {
        if ($dom_mode eq 'already') {
            print "已经是汉化版本，无需重复写入。\n";
            start_lmstudio($install->{AppPath});
            set_language_to_zhcn();
            return;
        }
        die "无法自动关闭 LM Studio，请先完全退出 LM Studio 后重试。\n"
            unless stop_lmstudio($install->{AppPath});
        $closed_lmstudio = 1;
        copy_atomic($dom_src, $dom_path);
        print "已补充：$dom_name\n";
        start_lmstudio($install->{AppPath});
        set_language_to_zhcn();
        return;
    }

    my %preflight;
    $preflight{$_} = sha256_file(File::Spec->catfile($install->{RendererDir}, $_)) for @orig_names;
    die "无法自动关闭 LM Studio，请先完全退出 LM Studio 后重试。\n"
        unless stop_lmstudio($install->{AppPath});
    $closed_lmstudio = 1;
    for my $name (@orig_names) {
        die "关闭 LM Studio 期间文件发生了变化，未写入任何文件，请重新运行。\n"
            unless sha256_file(File::Spec->catfile($install->{RendererDir}, $name)) eq $preflight{$name};
    }

    make_path($backup_dir) unless -d $backup_dir;
    unlink $manifest_path if -f $manifest_path;
    for my $name (@orig_names) {
        my $src = File::Spec->catfile($install->{RendererDir}, $name);
        my $dst = File::Spec->catfile($backup_dir, "$name.orig");
        if (-f $dst && sha256_file($dst) eq sha256_file($src)) {
            print "原版备份已存在且匹配：$name\n";
        } else {
            copy_atomic($src, $dst);
            print "已备份原版文件：$name\n";
        }
    }

    eval {
        for my $file (@{$dict_plan->{Files}}) {
            write_text($file->{Path}, $file->{PatchedText});
            print "已写入：$file->{Name}\n";
        }
        write_text($index_plan->{Path}, $index_plan->{PatchedText});
        print "已更新：index.html（追加 zh_cn_hardcoded.js 引用）\n";
        if ($dom_mode ne 'already') {
            copy_atomic($dom_src, $dom_path);
            print "已写入：$dom_name\n";
        }
    };
    if (my $err = $@) {
        for my $name (@orig_names) {
            eval { copy_atomic(File::Spec->catfile($backup_dir, "$name.orig"), File::Spec->catfile($install->{RendererDir}, $name)); };
        }
        if ($dom_mode ne 'already') {
            if ($dom_existed) {
                eval { write_text($dom_path, $old_dom_text); };
            } else {
                unlink $dom_path if -f $dom_path;
            }
        }
        die "写入失败，已尝试自动回滚原文件：$err";
    }

    my $ok = 1;
    for my $file (@{$dict_plan->{Files}}) {
        my $same = read_text($file->{Path}) eq $file->{PatchedText};
        $ok &&= $same;
        print "校验 $file->{Name}：" . ($same ? "✅ 通过\n" : "❌ 失败\n");
    }
    my $index_ok = read_text($index_plan->{Path}) eq $index_plan->{PatchedText};
    my $dom_ok = -f $dom_path && sha256_file($dom_path) eq sha256_file($dom_src);
    print "校验 index.html：" . ($index_ok ? "✅ 通过\n" : "❌ 失败\n");
    print "校验 $dom_name：" . ($dom_ok ? "✅ 通过\n" : "❌ 失败\n");
    $ok &&= $index_ok && $dom_ok;
    unless ($ok) {
        for my $name (@orig_names) {
            eval { copy_atomic(File::Spec->catfile($backup_dir, "$name.orig"), File::Spec->catfile($install->{RendererDir}, $name)); };
        }
        if ($dom_mode ne 'already') {
            if ($dom_existed) {
                eval { write_text($dom_path, $old_dom_text); };
            } else {
                unlink $dom_path if -f $dom_path;
            }
        }
        die "校验失败，已尝试恢复原文件；如仍异常可重新安装 LM Studio。\n";
    }

    write_manifest($install, $version, \@orig_names, [@orig_names, $dom_name]);
    set_language_to_zhcn();
    print "\n汉化已应用 ✅ 正在重新启动 LM Studio...\n";
    start_lmstudio($install->{AppPath});
}

sub invoke_restore {
    my ($install, $version) = @_;
    my $manifest;
    if (-f $manifest_path) {
        eval { $manifest = read_json_file($manifest_path); };
    }
    my %backup_files;
    if ($manifest && ref($manifest->{original_sha256}) eq 'HASH') {
        for my $name (keys %{$manifest->{original_sha256}}) {
            $backup_files{$name} = File::Spec->catfile($backup_dir, "$name.orig");
        }
    }
    if (!%backup_files && -d $backup_dir) {
        opendir my $dh, $backup_dir or die "无法打开备份目录：$backup_dir\n";
        for my $file (grep { /\.orig\z/ && -f File::Spec->catfile($backup_dir, $_) } readdir $dh) {
            my $name = $file;
            $name =~ s/\.orig\z//;
            $backup_files{$name} = File::Spec->catfile($backup_dir, $file);
        }
        closedir $dh;
    }
    die "找不到原版备份文件，无法还原。若 LM Studio 已更新或重新安装，无需还原；否则请重新安装 LM Studio。\n"
        unless %backup_files;

    my %patched_hashes = $manifest && ref($manifest->{patched_sha256}) eq 'HASH'
        ? %{$manifest->{patched_sha256}} : ();
    my @plans;
    my @unknown;
    my %current_hashes;
    for my $name (sort keys %backup_files) {
        my $path = File::Spec->catfile($install->{RendererDir}, $name);
        unless (-f $path) {
            push @unknown, "$name 不存在（可能 LM Studio 已更新或更换了文件）";
            next;
        }
        my $cur = sha256_file($path);
        my $orig = sha256_file($backup_files{$name});
        $current_hashes{$name} = $cur;
        next if $cur eq $orig;
        if (($patched_hashes{$name} && $cur eq $patched_hashes{$name}) || $force) {
            push @plans, $name;
        } else {
            push @unknown, "$name 的当前内容不是本补丁或官方原版";
        }
    }

    my $dom_path = File::Spec->catfile($install->{RendererDir}, $dom_name);
    my $delete_dom = 0;
    if (-f $dom_path) {
        my $dom_hash = sha256_file($dom_path);
        my $marker_ok = index(read_text($dom_path), '__lmStudioZhDomPatchInstalled') >= 0;
        if (($patched_hashes{$dom_name} && $dom_hash eq $patched_hashes{$dom_name}) || $marker_ok || $force) {
            $delete_dom = 1;
        } else {
            push @unknown, "$dom_name 存在但不是本补丁写入的文件";
        }
    }
    die "发现无法确认来源的文件改动，为避免损坏软件已中止，未修改任何文件：\n  - " . join("\n  - ", @unknown) . "\n"
        if @unknown && !$force;

    if (!@plans && !$delete_dom) {
        print "已经是官方原版，无需还原 ✅\n";
        unlink $manifest_path if -f $manifest_path;
        start_lmstudio($install->{AppPath});
        return;
    }

    die "无法自动关闭 LM Studio，请先完全退出 LM Studio 后重试。\n"
        unless stop_lmstudio($install->{AppPath});
    $closed_lmstudio = 1;
    for my $name (@plans) {
        die "关闭 LM Studio 期间文件发生了变化，未写入任何文件，请重新运行。\n"
            unless sha256_file(File::Spec->catfile($install->{RendererDir}, $name)) eq $current_hashes{$name};
    }

    for my $name (@plans) {
        copy_atomic($backup_files{$name}, File::Spec->catfile($install->{RendererDir}, $name));
        print "已还原：$name\n";
    }
    if ($delete_dom) {
        unlink $dom_path or die "无法删除：$dom_path\n";
        print "已删除：$dom_name\n";
    }

    my $ok = 1;
    for my $name (sort keys %backup_files) {
        my $path = File::Spec->catfile($install->{RendererDir}, $name);
        my $same = -f $path && sha256_file($path) eq sha256_file($backup_files{$name});
        $ok &&= $same;
        print "校验 $name：" . ($same ? "✅ 与官方原版一致\n" : "❌ 不一致\n");
    }
    my $dom_gone = !-f $dom_path;
    $ok &&= $dom_gone;
    print "校验 $dom_name 已移除：" . ($dom_gone ? "✅\n" : "❌\n");
    die "还原校验失败，请重新运行或重新安装 LM Studio。\n" unless $ok;
    unlink $manifest_path if -f $manifest_path;
    print "\n已恢复为官方原版 ✅ 正在重新启动 LM Studio...\n";
    start_lmstudio($install->{AppPath});
}

eval {
    $install = find_lmstudio_install();
    die "找不到 LM Studio 的安装目录。\n请确认已安装 macOS 版 LM Studio；如果装在自定义位置，可设置环境变量 LMSTUDIO_DIR 指向 LM Studio.app 后重试。\n"
        unless $install;
    print "LM Studio renderer 目录：" . $install->{RendererDir} . "\n";
    my $version = get_lmstudio_version($install);
    print "检测到 LM Studio 版本：" . ($version || '未知') . "\n";
    if ($action eq 'apply') {
        invoke_apply($install, $version);
    } else {
        invoke_restore($install, $version);
    }
};
if (my $err = $@) {
    print "\n操作失败：$err";
    if ($closed_lmstudio && !$no_restart && $install) {
        eval { start_lmstudio($install->{AppPath}); };
    }
    exit 1;
}
exit 0;
